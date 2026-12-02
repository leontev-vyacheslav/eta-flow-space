import type { DescriptiveBaseModel } from "../abstractions/descriptive-base-model";
import type { EntityModel } from "../abstractions/entity-base-model";
import type { TimestampBaseModel } from "../abstractions/timestamp-base-model";
import type { DeviceSettingsModel } from "./device-settings.model";
import type { FlowModel } from "./flow-model";
import type { ObjectLocationModel } from "./object-location-model";
import type { ReportModel } from "./report-model";

export interface DeviceModel extends EntityModel, DescriptiveBaseModel, TimestampBaseModel {
    flowId: number;

    updateStateInterval: number;

    lastStateUpdate: Date;

    // position in device lists; the API already returns devices (and flows) in this order
    order: number | null;

    flow?: FlowModel;

    objectLocation?: ObjectLocationModel;

    settings: DeviceSettingsModel,

    reports?: ReportModel[];

    mnemoschemaCode: string;

    linkedDevices: (EntityModel & DescriptiveBaseModel & { reports?: ReportModel[] }) [];
}

export interface MnemoschemaSelectorModel  {
    deviceId: number;

    sourceDeviceId: number;

    device:  DescriptiveBaseModel;

    sourceDevice: DescriptiveBaseModel;

    linkedDevices: { deviceId: number, deviceCode: string, deviceName: string, deviceDescription: string }[];
}
