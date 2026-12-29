import { Logger } from '@nestjs/common';
import { Sequelize } from 'sequelize';
import { DeviceDataModel, DeviceStateDataModel } from '../../../database/models';
import { SharedStoreService } from '../shared-store/shared-store.service';
import { DeviceStateDispatcherService } from './device-state-dispatcher.service';

describe('DeviceStateDispatcherService device enablement', () => {
    const setup = (updateCount = 1) => {
        const transaction = {};
        const database = { transaction: jest.fn(async (work: (t: object) => Promise<boolean>) => work(transaction)) };
        const devices = {
            findAll: jest.fn().mockResolvedValue([{ id: 7 }]),
            update: jest.fn().mockResolvedValue([updateCount]),
        };
        const states = { create: jest.fn().mockResolvedValue({}) };
        const store = { getDeviceState: jest.fn().mockResolvedValue({ timestamp: 123, temperature: 42 }) };
        const service = new DeviceStateDispatcherService(
            store as unknown as SharedStoreService,
            database as unknown as Sequelize,
            devices as unknown as typeof DeviceDataModel,
            states as unknown as typeof DeviceStateDataModel,
        );
        return { service, database, devices, states, store, transaction };
    };

    afterEach(() => jest.restoreAllMocks());

    it('saves enabled devices and updates their schedule in the same transaction', async () => {
        const { service, devices, states, transaction } = setup();
        await service.storeDeviceState();

        expect(devices.findAll).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ isEnabled: true }) as unknown }));
        expect(devices.update).toHaveBeenCalledWith({ lastStateUpdate: expect.any(Date) as unknown }, { where: { id: 7, isEnabled: true }, transaction });
        expect(states.create).toHaveBeenCalledWith({ deviceId: 7, state: { timestamp: 123, temperature: 42 } }, { transaction });
        expect(devices.update.mock.invocationCallOrder[0]).toBeLessThan(states.create.mock.invocationCallOrder[0]);
    });

    it('skips a device disabled between selecting due devices and taking the transaction lock', async () => {
        const { service, states } = setup(0);
        await service.storeDeviceState();
        expect(states.create).not.toHaveBeenCalled();
    });

    it('leaves the save schedule untouched when no valid cached state is available', async () => {
        const { service, store, devices, database } = setup();
        store.getDeviceState.mockResolvedValue(null);
        await service.storeDeviceState();
        expect(database.transaction).not.toHaveBeenCalled();
        expect(devices.update).not.toHaveBeenCalled();
    });

    it('lets a failed state insert roll back the schedule update', async () => {
        const { service, states, database } = setup();
        states.create.mockRejectedValue(new Error('insert failed'));
        jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        await service.storeDeviceState();
        await expect(database.transaction.mock.results[0].value).rejects.toThrow('insert failed');
    });
});
