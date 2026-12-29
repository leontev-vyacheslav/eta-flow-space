import { DeviceService } from './device.service';
import { DeviceDataModel, MnemoschemaSelectorDataModel, ReportDataModel } from '../database/models';

describe('DeviceService.getDevice', () => {
    const own = { id: 7, code: 'new-boiler-room', name: 'New', description: 'New boiler room' };

    const setup = (selector: { sourceDeviceId: number } | null, selectorRows: { device: object }[] = []) => {
        const deviceModel = {
            findOne: jest.fn().mockResolvedValue({
                ...own,
                flow: null,
                objectLocation: null,
                reports: [],
                mnemoschemaSelector: selector ? { sourceDevice: { code: 'source-boiler-room' } } : null,
            }),
            findAll: jest.fn().mockResolvedValue([own]),
        };
        const selectorModel = {
            findOne: jest.fn().mockResolvedValue(selector),
            findAll: jest.fn().mockResolvedValue(selectorRows),
        };
        const service = new DeviceService(deviceModel as unknown as typeof DeviceDataModel, selectorModel as unknown as typeof MnemoschemaSelectorDataModel);

        return { service, deviceModel, selectorModel };
    };

    it('a device without a diagram selector uses its own diagram (was a 500)', async () => {
        const { service, deviceModel, selectorModel } = setup(null);

        const device = (await service.getDevice(7)) as unknown as { mnemoschemaCode: string; linkedDevices: object[] };

        expect(device.mnemoschemaCode).toBe('new-boiler-room');
        expect(device.linkedDevices).toEqual([own]);
        expect(deviceModel.findOne).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 7, isEnabled: true } }));
        expect(deviceModel.findAll).toHaveBeenCalledWith(
            expect.objectContaining({
                include: [{ model: ReportDataModel, as: 'reports', limit: 10 }],
                where: { id: 7, isEnabled: true },
            }),
        );
        expect(selectorModel.findAll).not.toHaveBeenCalled();
    });

    it('a device with a selector uses the source device diagram and lists every device on it', async () => {
        const other = { id: 8, code: 'meter', name: 'Meter', description: 'Heat meter', reports: [{ id: 42, description: 'Daily report' }] };
        const { service, selectorModel } = setup({ sourceDeviceId: 3 }, [{ device: own }, { device: other }]);

        const device = (await service.getDevice(7)) as unknown as { mnemoschemaCode: string; linkedDevices: object[] };

        expect(device.mnemoschemaCode).toBe('source-boiler-room');
        expect(device.linkedDevices).toEqual([own, other]);
        expect(selectorModel.findAll).toHaveBeenCalledWith(
            expect.objectContaining({
                include: [
                    expect.objectContaining({
                        as: 'device',
                        where: { isEnabled: true },
                        include: [{ model: ReportDataModel, as: 'reports', limit: 10 }],
                    }),
                ],
            }),
        );
    });

    it('does not resolve linked devices for a disabled or missing device', async () => {
        const { service, deviceModel, selectorModel } = setup(null);
        deviceModel.findOne.mockResolvedValue(null);

        expect(await service.getDevice(7)).toBeNull();
        expect(selectorModel.findOne).not.toHaveBeenCalled();
    });

    it('filters device lists and code lookups by the enabled flag', async () => {
        const { service, deviceModel } = setup(null);
        await service.getDevices(12);
        expect(deviceModel.findAll).toHaveBeenCalledWith(expect.objectContaining({ where: { isEnabled: true } }));

        await service.getDeviceByCode('new-boiler-room');
        expect(deviceModel.findOne).toHaveBeenCalledWith({ where: { code: 'new-boiler-room', isEnabled: true } });
    });
});
