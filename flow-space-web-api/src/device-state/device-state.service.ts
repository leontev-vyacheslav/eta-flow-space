import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, ProjectionAlias, literal, where } from 'sequelize';
import { SharedStoreService } from '../common/services/shared-store/shared-store.service';
import { DeviceStateDataModel, MnemoschemaSelectorDataModel, DeviceDataModel } from '../database/models';
import { I18nService } from 'nestjs-i18n';

function fieldToJsonbPath(field: string): string {
    const parts = field.split('.');
    return parts
        .map((part, i) => {
            const arrayMatch = part.match(/^(\w+)\[(\d+)\]$/);
            if (arrayMatch) {
                const [, key, index] = arrayMatch;
                const op = i === parts.length - 1 ? '->>' : '->';
                return `-> '${key}' ${op} ${index}`;
            }
            const op = i === parts.length - 1 ? '->>' : '->';
            return `${op} '${part}'`;
        })
        .join(' ');
}

@Injectable()
export class DeviceStateService {
    constructor(
        @InjectModel(DeviceDataModel)
        private readonly deviceModel: typeof DeviceDataModel,
        @InjectModel(DeviceStateDataModel)
        private readonly deviceStateModel: typeof DeviceStateDataModel,
        @InjectModel(MnemoschemaSelectorDataModel)
        private readonly mnemoschemaSelectorModel: typeof MnemoschemaSelectorDataModel,
        private readonly sharedStoreService: SharedStoreService,
        private readonly i18n: I18nService,
    ) {}

    async getDeviceStatesByDates(deviceId: number, beginDate: Date, endDate: Date, fields: string[]): Promise<DeviceStateDataModel[]> {
        const deviceStateFields: ProjectionAlias[] = fields.map((f): ProjectionAlias => [literal(`"DeviceStateDataModel"."state" ${fieldToJsonbPath(f)}`), f]);

        const notNullConditions = fields.map((f) => where(literal(`"DeviceStateDataModel"."state" ${fieldToJsonbPath(f)}`), { [Op.ne]: null }));

        const deviceStates = await this.deviceStateModel.findAll({
            attributes: ['id', 'deviceId', ...deviceStateFields, 'createdAt'],
            where: {
                deviceId: deviceId,
                createdAt: {
                    [Op.between]: [beginDate, endDate],
                },
                [Op.and]: notNullConditions,
            },
        });

        return deviceStates;
    }

    async getDeviceStates(targetDeviceId: number): Promise<Record<string, Partial<DeviceStateDataModel>>> {
        const result: Record<string, Partial<DeviceStateDataModel>> = {};
        const mnemoschemaSelector = await this.mnemoschemaSelectorModel.findOne({
            attributes: ['sourceDeviceId'],
            where: {
                deviceId: targetDeviceId,
            },
        });

        // the states of every device on the diagram, keyed by device code as the diagram reads them;
        // a device without a selector shows its own diagram, so only its own state
        const linkedDevices: { id: number; code: string }[] = mnemoschemaSelector
            ? (
                  await this.mnemoschemaSelectorModel.findAll({
                      attributes: ['deviceId'],
                      where: {
                          sourceDeviceId: mnemoschemaSelector.sourceDeviceId,
                      },
                      include: [
                          {
                              model: this.deviceModel,
                              as: 'device',
                              attributes: ['code'],
                              where: { isEnabled: true },
                              required: true,
                          },
                      ],
                  })
              ).map((l) => ({ id: l.deviceId, code: l.device.code }))
            : await this.deviceModel.findAll({ attributes: ['id', 'code'], where: { id: targetDeviceId, isEnabled: true } });

        for (const linkedDevice of linkedDevices) {
            const linkedDeviceId = linkedDevice.id;
            const redisState = await this.sharedStoreService.getDeviceState<Record<string, unknown>>(linkedDeviceId);

            if (this.isValidState(redisState)) {
                result[linkedDevice.code] = {
                    id: 0,
                    deviceId: linkedDeviceId,
                    state: { isConnected: true, ...redisState },
                    createdAt: new Date(),
                    updatedAt: new Date(),
                };
            } else {
                const fallbackState = await this.getFallbackState(linkedDeviceId);
                result[linkedDevice.code] = fallbackState;
            }
        }

        return result;
    }

    private isValidState(state: Record<string, unknown> | null): state is Record<string, unknown> {
        if (!state) {
            return false;
        }
        const keys = Object.keys(state);

        return keys.length > 0 && keys.some((k) => state[k] !== null && state[k] !== undefined);
    }

    private async getFallbackState(deviceId: number): Promise<Partial<DeviceStateDataModel>> {
        const deviceState = await this.deviceStateModel.findOne({
            where: {
                deviceId,
                [Op.and]: [literal(`state <> '{}'::jsonb`), { state: { [Op.ne]: null } }],
            },
            order: [['createdAt', 'DESC']],
        });

        if (!deviceState) {
            return {
                state: { isConnected: false },
            };
        }

        return {
            ...deviceState.toJSON<Record<string, unknown>>(),
            state: { isConnected: false, ...deviceState.state },
        };
    }
}
