import { useCallback, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { useDashboardPage } from "../../dashboard-page-context"
import dxPopover from "devextreme/ui/popover";
import { DashboardIcon, GraphIcon, HelpIcon, JsonIcon, TypeIcon, VariableIcon, WeatherForecastIcon } from "../../../../constants/app-icons";
import type { SchemaTypeInfoPropertiesChainModel } from "../../../../helpers/data-helper";
import { showAlertDialog } from "../../../../utils/dialogs";
import { formatDateTime, formatNumber, getEnumDescription, isDateTime } from "../../../../helpers/state-value-format";

import './mnemoschema-popover.scss';
import { graphService } from "../../../../components/dialogs/graph-dialog/graph-dialog";
import { jsonViewService } from "../../../../components/dialogs/json-view-dialog/json-view-service";
import { weatherForecastService } from "../../../../components/dialogs/weather-forecast-dialog/weather-forecast-dialog";
import { selectIsAdmin } from "../../../../contexts/auth-selectors";
import { useAuthStore } from "../../../../contexts/auth-store";
import { useAppData } from "../../../../contexts/app-data/app-data";
import React from "react";

function parseDataStateAttributesWithRegex(dataStateAttr: string): { deviceCode: string, propertiesChain: string }[] {
    // data-state="states['spring1-boiler-room'].boilers[0].temp;states['spring1-boiler-room'].boilers[0].pressure;states['mercury230-29930705'].currentL1"
    const items = dataStateAttr.split(';').filter(s => s.trim() !== '');
    const pattern = /^states\['([^']+)'\]\.(.+)$/;

    return items.map(item => {
        const trimmed = item.trim();
        const match = trimmed.match(pattern);
        if (!match) {
            return null;
        }
        const [, deviceCode, propertiesChain] = match;
        return { deviceCode, propertiesChain };
    }).filter(Boolean) as { deviceCode: string, propertiesChain: string }[];
    // [{deviceCode: "spring1-boiler-room", propertiesChain: "boilers[0].temp"}, {deviceCode: "spring1-boiler-room", propertiesChain: "boilers[0].pressure"}, {deviceCode: "mercury230-29930705", propertiesChain: "currentL1"}]}
}

export const useMnemoschemaPopover = () => {
    const isAdmin = useAuthStore(selectIsAdmin);
    const { getDeviceAsync, getDeviceByCodeAsync } = useAppData();
    const { schemasTypeInfoPropertiesChain, dataschemas, device } = useDashboardPage();
    const popoverInstance = useRef<dxPopover<any>>(null);
    const escapeHandlerRef = useRef<((e: KeyboardEvent) => void) | null>(null); // Track the handler
    const popoverContentReactRootRef = useRef<ReturnType<typeof createRoot> | null>(null); // Store the root
    const popoverContainerRef = useRef<HTMLDivElement | null>(null); // Store the container
    const popoverTitleContainerRef = useRef<HTMLDivElement>(null);
    const popoverTitleReactRootRef = useRef<ReturnType<typeof createRoot> | null>(null);
    // the diagram element the open popover belongs to: its values are shown again after every state poll
    const openPopoverRef = useRef<{ dataStateAttr: string, target: Element } | null>(null);

    const showGraph = useCallback(async (deviceCode: string, propertyInfo: SchemaTypeInfoPropertiesChainModel) => {
        const graphDevice = await getDeviceByCodeAsync(deviceCode);
        popoverInstance.current?.hide();
        if (graphDevice) {
            graphService.show({ device: graphDevice, schemaTypeInfos: [propertyInfo] });
        }
    }, [getDeviceByCodeAsync]);

    const showWeatherForecast = useCallback(async (deviceCode: string) => {
        popoverInstance.current?.hide();
        const targetDevice = device?.code === deviceCode ? device : device?.linkedDevices.find(linkedDevice => linkedDevice.code === deviceCode);
        if (!targetDevice) {
            return;
        }
        const forecastDevice = targetDevice === device ? device : await getDeviceAsync(targetDevice.id);
        if (forecastDevice?.objectLocation) {
            weatherForecastService.show({ objectLocationId: forecastDevice.objectLocation.id, device: forecastDevice });
        }
    }, [device, getDeviceAsync]);

    const showEnumReference = useCallback((deviceCode: string, propertyInfo: SchemaTypeInfoPropertiesChainModel) => {
        const enumDescriptions: Record<string, string> = dataschemas?.[deviceCode]?.$defs?.[propertyInfo.typeInfo!.typeName]?.enumDescriptions ?? {};
        showAlertDialog({
            title: 'Информация',
            textRender: () => {
                return (
                    <>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 10 }} >
                            <div style={{ fontSize: 12, fontWeight: 500 }}>{propertyInfo.typeInfo?.ui.editor.label.text ?? ''}</div>
                            <div style={{ fontSize: 10, color: 'rgb(118, 118, 118)' }}>{propertyInfo.propertiesChainValuePair.propertiesChain}</div>
                        </div>
                        <table className='simple-grid' style={{ margin: 0, width: '100%', minWidth: '350px' }}>
                            <tbody>
                                {
                                    Object.entries(enumDescriptions).map(
                                        ([key, value]) =>
                                            <tr key={key} >
                                                <td style={{ width: 30 }}>{key}</td>
                                                <td>{value.split(' - ').shift()}</td>
                                                <td>{value.split(' - ').pop()}</td>
                                            </tr>
                                    )
                                }
                            </tbody>
                        </table>
                    </>
                )
            },
            callback: async () => { }
        });
    }, [dataschemas]);

    // admins only, in the popover of a device's info icon: opens the latest state of the device as JSON text
    const StateJsonLink = useCallback(({ deviceCode }: { deviceCode: string }) => {
        if (!isAdmin || !device) {
            return null;
        }
        const targetDevice = deviceCode === device.code ? device : device.linkedDevices.find(d => d.code === deviceCode);

        return (
            <JsonIcon size={16} style={{ cursor: 'pointer', flexShrink: 0 }} title='Состояние' data-state-json={deviceCode} onClick={() => {
                popoverInstance.current?.hide();
                jsonViewService.show({
                    kind: 'state',
                    statesDeviceId: device.id,
                    device: { id: targetDevice?.id ?? device.id, code: deviceCode, name: targetDevice?.name || deviceCode }
                });
            }} />
        );
    }, [device, isAdmin]);

    const PropertyInfoTable = useCallback(({ propertyInfosDict, formattedValues, withStateJson }: {
        propertyInfosDict: Record<string, SchemaTypeInfoPropertiesChainModel[]>,
        formattedValues: Map<SchemaTypeInfoPropertiesChainModel, React.ReactNode>,
        withStateJson: boolean
    }) => {
        const linkedDevicesCount = dataschemas ? Object.keys(dataschemas).length : 1;
        const deviceCodes = Object.keys(propertyInfosDict);

        return (
            <>
                <table className='simple-grid'>
                    <thead>
                        <tr><th colSpan={2}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'center', position: 'relative' }}>
                                <VariableIcon size={16} />Свойства
                                {/* one device: its state link in the header; several: in each device's row */}
                                {withStateJson && deviceCodes.length === 1
                                    ? <span style={{ position: 'absolute', right: 0, display: 'flex' }}><StateJsonLink deviceCode={deviceCodes[0]} /></span>
                                    : null}
                            </div>
                        </th></tr>
                    </thead>
                </table>
                {/* the rows scroll under the fixed header, like the emergency popover */}
                <div className="simple-grid-body-scroller" style={{ overflowY: 'auto', maxHeight: '250px' }}>
                    <table className='simple-grid'>
                        <tbody>
                            {Object.keys(propertyInfosDict).map((deviceCode, index) => {
                                const propertyInfos = propertyInfosDict[deviceCode];
        
                                return (
                                    <React.Fragment key={`${deviceCode}-${index}`}>
                                        {linkedDevicesCount > 1 ? <tr>
                                            <td colSpan={2}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                                    <DashboardIcon size={16} />
                                                    <strong style={{ flex: 1 }}>{device?.linkedDevices.find(d => d.code === deviceCode)?.description}</strong>
                                                    {withStateJson && deviceCodes.length > 1 ? <StateJsonLink deviceCode={deviceCode} /> : null}
                                                </div>
                                            </td>
                                        </tr> : null}
                                        {propertyInfos.map((propertyInfo: SchemaTypeInfoPropertiesChainModel) => {
                                            const value = formattedValues.get(propertyInfo);
        
                                            return (
                                                <tr key={propertyInfo.propertiesChainValuePair.propertiesChain}>
                                                    <td>
                                                        <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                                                            <span style={{ fontSize: '1em' }}>{propertyInfo.typeInfo?.ui.editor.label.text ?? ''}</span>
                                                            {isAdmin ?
                                                                <>
                                                                    <span style={{ display: 'flex', alignItems: 'center', fontSize: '0.85em', color: 'gray', gap: 5 }} >
                                                                        <VariableIcon size={12} />
                                                                        {propertyInfo.propertiesChainValuePair.propertiesChain}
                                                                    </span>
                                                                    <span style={{ display: 'flex', alignItems: 'center', fontSize: '0.85em', color: 'gray', gap: 5 }}>
                                                                        <TypeIcon size={12} />
                                                                        {propertyInfo.typeInfo?.typeName}
                                                                    </span>
                                                                </>
                                                                : null}
                                                        </div>
                                                    </td>
                                                    <td >
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                            <b style={{ width: '100%' }}>{value}</b>
                                                            {propertyInfo.typeInfo?.ui.chart ? <GraphIcon data-state-graph={propertyInfo.propertiesChainValuePair.propertiesChain} alignmentBaseline="middle" size={16} style={{ cursor: 'pointer' }}
                                                                onClick={() => showGraph(deviceCode, propertyInfo)} /> : null}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </React.Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </>
        );
    }, [StateJsonLink, dataschemas, device, isAdmin, showGraph]);


    const popoverContentRender = useCallback((propertyInfosDict: Record<string, SchemaTypeInfoPropertiesChainModel[]>, target: Element) => {
        // formatted per popover; the property infos are shared memoized context data and must not be mutated
        const formattedValues = new Map<SchemaTypeInfoPropertiesChainModel, React.ReactNode>();

        for (const deviceCode of Object.keys(propertyInfosDict)) {
            const propertyInfos = propertyInfosDict[deviceCode];

            for (const propertyInfo of propertyInfos) {
                let value = propertyInfo.propertiesChainValuePair.value;
                if (propertyInfo.typeInfo?.typeName === 'boolean') {
                    value = value === true ? 'Да' : 'Нет';
                }
                if (propertyInfo.typeInfo?.typeName === 'number') {
                    value = value === null || value === undefined ? '—' : formatNumber(value, propertyInfo.typeInfo);
                }

                if (isDateTime(propertyInfo.typeInfo)) {
                    value = formatDateTime(value, target.getAttribute('data-state-format'));
                } else if (propertyInfo.typeInfo?.isEnum) {
                    const enumDescription = getEnumDescription(dataschemas?.[deviceCode], propertyInfo.typeInfo.typeName, value);
                    if (isAdmin) {
                        value = enumDescription ? enumDescription + ' (' + value + ')' : <span style={{ color: 'red' }}>Ошибка ({value})</span>
                        value = (
                            <div style={{ display: 'flex', gap: 5 }}>
                                <span>{value}</span>
                                <HelpIcon style={{ cursor: 'pointer' }} size={14} onClick={() => {
                                    popoverInstance.current!.hide();
                                    showEnumReference(deviceCode, propertyInfo);
                                }} />
                            </div>
                        );
                    } else {
                        value = enumDescription ? enumDescription : <span style={{ color: 'red' }}>Ошибка ({value})</span>
                    }
                } else {
                    const unit = propertyInfo.typeInfo?.unit;
                    value = `${value}${unit ? ' ' + unit : ''}`;
                }
                formattedValues.set(propertyInfo, value);
            }
        }

        const weatherDeviceCode = target.id === 'weather-icon-hitbox' ? Object.keys(propertyInfosDict)[0] : undefined;

        return (
            <>
                <PropertyInfoTable propertyInfosDict={propertyInfosDict} formattedValues={formattedValues}
                    withStateJson={(target.getAttribute('href') ?? target.getAttribute('xlink:href')) === '#infoIcon'} />
                {weatherDeviceCode &&
                    <button
                        type='button'
                        className='mnemoschema-weather-forecast-link'
                        disabled={weatherDeviceCode === device?.code && !device.objectLocation}
                        onClick={() => showWeatherForecast(weatherDeviceCode)}>
                        <WeatherForecastIcon size={16} aria-hidden='true' />
                        <span>Прогноз погоды</span>
                    </button>}
            </>
        );
    }, [PropertyInfoTable, dataschemas, device, isAdmin, showEnumReference, showWeatherForecast]);

    useEffect(() => {
        return () => {
            queueMicrotask(() => {
                popoverInstance.current?.dispose();
                popoverInstance.current = null;

                popoverContentReactRootRef.current?.unmount();
                popoverContentReactRootRef.current = null;
                popoverContainerRef.current?.remove();
                popoverContainerRef.current = null;

                popoverTitleReactRootRef.current?.unmount();
                popoverTitleReactRootRef.current = null;
                popoverTitleContainerRef.current?.remove();
                popoverTitleContainerRef.current = null;
            })
        };
    }, []);

    const PopoverTitle = () => {
        return (
            <a className="popup-close-button" onClick={() => popoverInstance.current?.hide()}>
                <span aria-hidden="true">×</span>
            </a>
        );
    }

    // the property infos of a diagram element from the current states, grouped by device
    const resolvePropertyInfos = useCallback((dataStateAttr: string) => {
        const propertyInfosDict: Record<string, SchemaTypeInfoPropertiesChainModel[]> = {};
        for (const { deviceCode, propertiesChain } of parseDataStateAttributesWithRegex(dataStateAttr)) {
            const propertyInfo = schemasTypeInfoPropertiesChain?.[deviceCode]
                ?.find(({ propertiesChainValuePair }) => propertiesChainValuePair.propertiesChain === propertiesChain);
            if (propertyInfo) {
                (propertyInfosDict[deviceCode] ??= []).push(propertyInfo);
            }
        }

        return propertyInfosDict;
    }, [schemasTypeInfoPropertiesChain]);

    // new states (a poll) while a popover is open: it shows the new values of its element;
    // a popover whose element has no values any more (another device opened) is closed
    useEffect(() => {
        const openPopover = openPopoverRef.current;
        if (!openPopover || !popoverContentReactRootRef.current) {
            return;
        }
        const propertyInfosDict = resolvePropertyInfos(openPopover.dataStateAttr);
        if (Object.keys(propertyInfosDict).length === 0) {
            popoverInstance.current?.hide();
            return;
        }
        popoverContentReactRootRef.current.render(popoverContentRender(propertyInfosDict, openPopover.target));
    }, [popoverContentRender, resolvePropertyInfos]);

    return useCallback((event: MouseEvent) => {
        // data-state="states['spring1-boiler-room'].boilers[0].temp;states['spring1-boiler-room'].boilers[0].pressure;states['mercury230-29930705'].currentL1"
        const target = (event.target as Element)?.closest?.("[data-state]");
        if (!target) {
            return;
        }
        const dataStateAttr = target.getAttribute("data-state");

        if (!dataStateAttr) {
            return;
        }

        if (popoverInstance.current) {
            popoverInstance.current.dispose();
        }
        const propertyInfosDict = resolvePropertyInfos(dataStateAttr);

        if (Object.keys(propertyInfosDict).length === 0) {
            return;
        }

        document.querySelectorAll("[data-mnemoschema-popover]").forEach(element => {
            try {
                element.remove();
            } catch (error) {
                console.error(error);
            }
        });

        const popoverContainer = document.createElement('div');
        popoverContainer.setAttribute('data-mnemoschema-popover', '');
        document.body.appendChild(popoverContainer);
        popoverContainerRef.current = popoverContainer; // Store it

        const popoverContentContainer = document.createElement('div');
        const popoverContentReactRoot = createRoot(popoverContentContainer);
        popoverContentReactRootRef.current = popoverContentReactRoot; // Store it

        const popoverTitleContainer = document.createElement('div');
        popoverTitleContainerRef.current = popoverTitleContainer;

        const popoverTitleReactRoot = createRoot(popoverTitleContainer);
        popoverTitleReactRootRef.current = popoverTitleReactRoot;
        openPopoverRef.current = { dataStateAttr, target };

        // Create escape key handler
        escapeHandlerRef.current = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && popoverInstance.current) {
                popoverInstance.current.hide();
            }
        };
        popoverInstance.current = new dxPopover(popoverContainer, {
            minWidth: 200,
            shading: false,
            hideOnOutsideClick: true,
            showTitle: true,
            onShown: () => {
                // Add escape key listener when popover is shown
                if (escapeHandlerRef.current) {
                    document.addEventListener('keydown', escapeHandlerRef.current);
                }
            },
            onHidden: () => {
                // Remove escape key listener when popover is hidden
                if (escapeHandlerRef.current) {
                    document.removeEventListener('keydown', escapeHandlerRef.current);
                    escapeHandlerRef.current = null;
                }
                if (openPopoverRef.current?.target === target) {
                    openPopoverRef.current = null;
                }

                queueMicrotask(() => {
                    if (popoverContentReactRootRef.current) {
                        popoverContentReactRootRef.current.unmount();
                        popoverContentReactRootRef.current = null;
                    }
                    popoverContentContainer.remove();
                    if (popoverContainerRef.current) {
                        popoverContainerRef.current.remove();
                        popoverContainerRef.current = null;
                    }
                });
            },
            contentTemplate: () => {
                popoverContentReactRoot.render(popoverContentRender(propertyInfosDict, target));
                return popoverContentContainer;
            },
            titleTemplate: () => {
                popoverTitleReactRoot.render(
                    <PopoverTitle />
                )
                return popoverTitleContainer;
            },
            wrapperAttr: {
                class: 'mnemoschema-popover'
            },
            position: {
                at: "top left",
                my: "top left",
                of: window,
                offset: {
                    x: event.clientX,
                    y: event.clientY
                },
                collision: 'flipfit'
            },
        });

        popoverInstance.current.show();
    }, [popoverContentRender, resolvePropertyInfos]);
}
