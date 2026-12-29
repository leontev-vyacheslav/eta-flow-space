import { Table, Column, Model, DataType, PrimaryKey, AutoIncrement, ForeignKey, BelongsTo, HasMany, HasOne } from 'sequelize-typescript';
import { FlowDataModel } from './flow.data-model';
import { DeviceTypeDataModel } from './device-type.data-model';
import { MnemoschemaSelectorDataModel } from './mnemoschema-selector.data-model';
import { ObjectLocationDataModel } from './object-location.data-model';
import { DeviceStateDataModel } from './device-state.data-model';
import { EmergencyStateDataModel } from './emergency-state.data-model';
import { EmergencyDataModel } from './emergency.data-model';
import { UserDeviceLinkDataModel } from './user-device-link.data-model';
import { ReportDataModel } from './report-data-model';

@Table({
    tableName: 'device',
    freezeTableName: true,
    timestamps: true,
})
export class DeviceDataModel extends Model {
    @PrimaryKey
    @AutoIncrement
    @Column(DataType.INTEGER)
    declare id: number;

    @Column({
        type: DataType.STRING(32),
        allowNull: false,
        unique: true,
    })
    declare code: string;

    @Column({
        type: DataType.STRING(32),
        allowNull: true,
    })
    declare name: string;

    @Column({
        type: DataType.STRING(32),
        allowNull: true,
    })
    declare description: string;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: true,
    })
    declare isEnabled: boolean;

    @ForeignKey(() => DeviceTypeDataModel)
    @Column(DataType.INTEGER)
    declare deviceTypeId: number | null;

    @BelongsTo(() => DeviceTypeDataModel, 'deviceTypeId')
    declare deviceType?: DeviceTypeDataModel;

    @ForeignKey(() => FlowDataModel)
    @Column(DataType.INTEGER)
    declare flowId: number;

    @BelongsTo(() => FlowDataModel, 'flowId')
    declare flow?: FlowDataModel;

    @ForeignKey(() => ObjectLocationDataModel)
    @Column(DataType.INTEGER)
    declare objectLocationId: number;

    @BelongsTo(() => ObjectLocationDataModel, 'objectLocationId')
    declare objectLocation?: ObjectLocationDataModel;

    @Column({
        type: DataType.JSON,
        allowNull: true,
    })
    declare settings: Record<string, any>;

    // position in device lists, ascending; devices without one come after the ordered ones
    @Column({
        type: DataType.INTEGER,
        allowNull: true,
    })
    declare order: number | null;

    @Column({
        type: DataType.INTEGER,
        allowNull: true,
    })
    declare updateStateInterval: number;

    @Column({
        type: DataType.DATE,
        allowNull: true,
    })
    declare lastStateUpdate: Date;

    @HasOne(() => MnemoschemaSelectorDataModel, 'deviceId')
    declare mnemoschemaSelector?: MnemoschemaSelectorDataModel;

    @HasMany(() => DeviceStateDataModel, 'deviceId')
    declare states?: DeviceStateDataModel[];

    @HasMany(() => EmergencyStateDataModel, 'deviceId')
    declare emergencyStates?: EmergencyStateDataModel[];

    @HasMany(() => UserDeviceLinkDataModel, 'deviceId')
    declare userDeviceLinks?: UserDeviceLinkDataModel[];

    @HasOne(() => EmergencyDataModel, 'deviceId')
    declare emergencies?: EmergencyDataModel;

    @HasMany(() => ReportDataModel, 'deviceId')
    declare reports?: ReportDataModel[];
}
