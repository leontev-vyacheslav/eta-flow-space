import { Item as TabPanelItem, TabPanel } from 'devextreme-react/tab-panel';
import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import PageHeader from "../../components/page-header/page-header";
import AppConstants from "../../constants/app-constants";
import { AdditionalMenuIcon, CircuitIcon, DashboardIcon, WideScreenIcon, GraphIcon, DataschemaIcon, HelpIcon, JsonIcon, ParamsIcon, RefreshIcon, ReportIcon, WarningLogIcon, WeatherForecastIcon, WideScreenExitIcon } from "../../constants/app-icons";
import type { MenuItemModel } from "../../models/menu-item-model";
import { IconTab } from '../../components/tab-utils/icon-tab';
import { useNavigate, useParams } from 'react-router';
import { DashboardPageContextProvider, useDashboardPage } from './dashboard-page-context';
import { getQuickGuid } from '../../utils/uuid';
import { NoData } from '../../components/no-data-widget/no-data-widget';
import { emergencyMuteManager } from '../../services/emergency-mute-manager';
import { MenuItemWithSubMenu } from '../../components/menu/menu-item/menu-item';
import { quickHelpReferenceService } from '../../components/dialogs/quick-reference-help-dialog/quick-reference-help-service';
import { graphService } from '../../components/dialogs/graph-dialog/graph-dialog.tsx';
import { emergencyLogService } from '../../components/dialogs/emergency-log-dialog/emergency-log-dialog.tsx';
import { weatherForecastService } from '../../components/dialogs/weather-forecast-dialog/weather-forecast-dialog.tsx';
import { jsonViewService } from '../../components/dialogs/json-view-dialog/json-view-service.ts';
import type { JsonViewKind } from '../../components/dialogs/json-view-dialog/json-view-dialog.tsx';
import { useAuthStore } from '../../contexts/auth-store.tsx';
import { selectIsAdmin } from '../../contexts/auth-selectors.ts';
import { kebabToCamel } from '../../utils/string-utils.ts';
import type { DeviceModel } from '../../models/flows/device-model.ts';
import type { IconType } from 'react-icons';
import { StatesFreshness } from './components/states-freshness/states-freshness';

// a menu item opening the JSON view of a device: one item for a diagram with one device, a submenu of its devices otherwise
function jsonViewMenuItem(kind: JsonViewKind, text: string, Icon: IconType, device: DeviceModel, deviceCodes: string[]): MenuItemModel {
    const show = (deviceCode: string) => {
        const targetDevice = deviceCode === device.code ? device : device.linkedDevices.find(d => d.code === deviceCode);
        jsonViewService.show({
            kind,
            statesDeviceId: device.id,
            device: { id: targetDevice?.id ?? device.id, code: deviceCode, name: targetDevice?.name || deviceCode }
        });
    };

    if (deviceCodes.length <= 1) {
        return { icon: () => <Icon size={20} />, text, onClick: () => show(deviceCodes[0] ?? device.code) };
    }

    return {
        render: () => <MenuItemWithSubMenu icon={<Icon size={20} />} text={text} />,
        items: deviceCodes.map(deviceCode => ({
            icon: () => <Icon size={20} />,
            text: `${kebabToCamel(device.linkedDevices.find(d => d.code === deviceCode)?.name || deviceCode)}...`,
            onClick: () => show(deviceCode)
        })),
    };
}

const DashboardPageInner = () => {
    const tabPanelRef = useRef<TabPanel>(null);
    const navigate = useNavigate();
    const isAdmin = useAuthStore(selectIsAdmin);
    const [tabIndex, setTabIndex] = useState<number>(0);
    const [isWideScreen, setIsWideScreen] = useState<boolean>(() => {
        const storedValue = localStorage.getItem('isMnemoschemaWideScreen');
        return storedValue ? JSON.parse(storedValue) : false;
    });

    const { setRefreshToken, schemasTypeInfoPropertiesChain, device, deviceStates, statesReceivedAt, isStatesStale } = useDashboardPage();
    const { flowCode } = useParams();
    const [ControlTabContent, setControlTabContent] = useState<ComponentType<any> | null>(null);
    const [MnemoschemaTabContent, setMnemoschemaTabContent] = useState<ComponentType<any> | null>(null);

    // DevExtreme 23.1 retains dxremove subscriptions when its React templates are rendered again.
    // Keep the tab configuration stable during polls; context consumers inside it still receive live states.
    const dashboardTabs = useMemo(() => (
        <TabPanel
            ref={tabPanelRef}
            swipeEnabled={false}
            animationEnabled={false}
            width={'100%'}
            height={'calc(100vh - 210px)'}
            loop
            className='dashboard-tabs'
            deferRendering
            onSelectedIndexChange={setTabIndex}>

            <TabPanelItem title='Мнемосхема' tabRender={(e) => <IconTab tab={e} icon={<CircuitIcon size={18} />} />}>
                {
                    MnemoschemaTabContent && tabIndex === 0 ?
                        <MnemoschemaTabContent />
                        : <NoData />
                }
            </TabPanelItem>

            <TabPanelItem title='Параметры' tabRender={(e) => <IconTab tab={e} icon={<ParamsIcon size={18} />} />}>
                {
                    ControlTabContent && tabIndex === 1
                        ? <ControlTabContent />
                        : <NoData />
                }
            </TabPanelItem>
        </TabPanel>
    ), [ControlTabContent, MnemoschemaTabContent, tabIndex]);

    const menuItems = useMemo(() => {

        const menuItems = [
            {
                icon: () => isWideScreen ? <WideScreenExitIcon size={20} color='black' /> : <WideScreenIcon size={20} color='black' />,
                onClick: () => {
                    setIsWideScreen(prev => {
                        const newValue = !prev;
                        localStorage.setItem('isMnemoschemaWideScreen', JSON.stringify(newValue));
                        return newValue;
                    });
                },
                disabled: tabIndex !== 0
            },
            {
                icon: () => <AdditionalMenuIcon size={20} color='black' />,
                items: [
                    {
                        icon: () => <RefreshIcon size={20} />,
                        text: 'Обновить...',
                        onClick: () => {
                            setRefreshToken(getQuickGuid());
                        }
                    },
                    ...(device && schemasTypeInfoPropertiesChain ? (Object.keys(schemasTypeInfoPropertiesChain).length > 1 ? [
                        {
                            render: () => <MenuItemWithSubMenu icon={<GraphIcon size={20} />} text={'Графики...'} />,
                            items: Object.keys(schemasTypeInfoPropertiesChain).map(deviceCode => {
                                const targetDevice = device?.linkedDevices.find(d => d.code === deviceCode);
                                return {

                                    icon: () => <GraphIcon size={20} />,
                                    text: `${kebabToCamel(targetDevice?.name || deviceCode)}...`,
                                    onClick: () => {
                                        if (targetDevice && schemasTypeInfoPropertiesChain) {
                                            const s = schemasTypeInfoPropertiesChain[deviceCode]?.filter(chain => chain.typeInfo?.ui.chart);
                                            graphService.show({ device: {
                                                id: targetDevice.id,
                                                code: targetDevice.code,
                                                name: targetDevice.name,
                                                description: targetDevice.description
                                            } as DeviceModel, schemaTypeInfos: s || [] });
                                        }
                                    }
                                }
                            }),
                        }
                    ] : [
                        {
                            icon: () => <GraphIcon size={20} />,
                            text: 'Графики...',
                            onClick: () => {
                                if (device && schemasTypeInfoPropertiesChain) {
                                    const s = schemasTypeInfoPropertiesChain[device.code]?.filter(chain => chain.typeInfo?.ui.chart);
                                    graphService.show({ device: device, schemaTypeInfos: s || [] });
                                }
                            }
                        }
                    ]) : []),
                    // the emergency log of each device of the diagram, listed like the graphs
                    ...(device && schemasTypeInfoPropertiesChain && Object.keys(schemasTypeInfoPropertiesChain).length > 1 ? [
                        {
                            render: () => <MenuItemWithSubMenu icon={<WarningLogIcon size={20} />} text={'Журнал аварий...'} />,
                            items: Object.keys(schemasTypeInfoPropertiesChain).map(deviceCode => {
                                const targetDevice = device?.linkedDevices.find(d => d.code === deviceCode);
                                return {
                                    icon: () => <WarningLogIcon size={20} />,
                                    text: `${kebabToCamel(targetDevice?.name || deviceCode)}...`,
                                    onClick: () => {
                                        if (targetDevice) {
                                            emergencyLogService.show({ device: targetDevice as DeviceModel });
                                        }
                                    }
                                }
                            }),
                        }
                    ] : [
                        {
                            icon: () => <WarningLogIcon size={20} />,
                            text: 'Журнал аварий...',
                            onClick: () => {
                                if (device) {
                                    emergencyLogService.show({ device: device });
                                }
                            }
                        }
                    ]),
                    {
                        icon: () => <WeatherForecastIcon size={20} />,
                        text: 'Прогноз погоды',
                        disabled: !device?.objectLocation,
                        onClick: () => {
                            if (device?.objectLocation) {
                                weatherForecastService.show({ device });
                            }
                        }
                    },
                    // admins only: the latest state and the data schema of each device of the diagram as JSON text
                    ...(isAdmin && device && deviceStates ? [
                        jsonViewMenuItem('state', 'Состояние...', JsonIcon, device, Object.keys(deviceStates)),
                        jsonViewMenuItem('dataschema', 'Схема...', DataschemaIcon, device, Object.keys(deviceStates)),
                    ] : []), {
                        icon: () => <HelpIcon size={20} />,
                        text: 'Справка...',
                        onClick: () => {
                            quickHelpReferenceService.show({ referenceKey: 'common/dashboard' });
                        }
                    },
                ]
            },

        ] as MenuItemModel[];
        if (device) {
            const reportItems = device.linkedDevices.flatMap(linkedDevice =>
                (linkedDevice.id === device.id ? device.reports : linkedDevice.reports)?.map(report => ({
                    icon: () => <ReportIcon size={20} />,
                    text: `${report.description}...`,
                    render: device.linkedDevices.length > 1 ? () => (
                        <div className='menu-item'>
                            <ReportIcon size={20} />
                            <div className='dx-menu-item-text'>
                                <div>{kebabToCamel(linkedDevice.name || linkedDevice.code)}</div>
                                <div style={{ fontSize: 11, color: AppConstants.colors.baseDarkgreyTextColor }}>{report.description}...</div>
                            </div>
                        </div>
                    ) : undefined,
                    onClick: () => {
                        navigate(`/reports/${report.id}`);
                    }
                })) ?? []
            );

            if (reportItems.length > 0) {
                menuItems[1].items!.splice(1, 0, {
                    render: () => <MenuItemWithSubMenu icon={<ReportIcon size={20} />} text={'Отчеты...'} />,
                    items: reportItems
                });
            }
        }

        return menuItems;

    }, [device, deviceStates, isAdmin, isWideScreen, navigate, schemasTypeInfoPropertiesChain, setRefreshToken, tabIndex]);

    useEffect(() => {
        (async () => {
            const results = await Promise.allSettled([
                import(`./components/control/control-form.tsx`),
                import(`./components/mnemoschema/mnemoschema.tsx`),
            ]);

            const [controlModule, mnemoschemaModule] = results.map(result =>
                result.status === 'fulfilled' ? result.value : null
            );
            setControlTabContent(() => controlModule ? controlModule.default : null);
            setMnemoschemaTabContent(() => mnemoschemaModule ? mnemoschemaModule.default : null);
            if (tabPanelRef?.current) {
                const tabIndex = tabPanelRef.current?.instance.option('selectedIndex');
                if (tabIndex) {
                    setTabIndex(-1);
                    setTimeout(() => {
                        setTabIndex(tabIndex);
                    }, 0);
                }
            }
        })();
    }, [flowCode]);

    useEffect(() => {
        const unlock = () => emergencyMuteManager.unlockAudio();
        document.addEventListener('click', unlock, { once: true });
        return () => document.removeEventListener('click', unlock);
    }, []);

    return (
        <>
            <PageHeader caption={() => {
                return <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span>Приборная панель</span>
                    <span style={{ fontSize: 12, fontWeight: 'normal', minHeight: 16, color: 'rgb(118, 118, 118)', display: 'flex', flexWrap: 'wrap', columnGap: 6 }}>
                        {device && device.flow ? <span>{device.flow.name + (isAdmin ? ` [${device.flow.id}]` : '')}</span> : null}
                        {device && device.flow && statesReceivedAt ? <span>·</span> : null}
                        <StatesFreshness receivedAt={statesReceivedAt} isStale={isStatesStale} />
                    </span>
                </div>
            }} menuItems={menuItems}>
                <DashboardIcon size={AppConstants.headerIconSize} />
            </PageHeader>
            {!isWideScreen ?
                <div className={'content-block'}>
                    <div className={'dx-card responsive-paddings dashboard-page-content'}>
                        {dashboardTabs}
                    </div>
                </div>
                : <div style={{ backgroundColor: 'white', height: 'calc(99% - 70px)', width: '99%' }} className={'content-block'}>
                    {
                        MnemoschemaTabContent ?
                            <MnemoschemaTabContent />
                            : <NoData />
                    }
                </div>}
        </>
    );
}

export const DashboardPage = () => {
    return (
        <DashboardPageContextProvider>
            <DashboardPageInner />
        </DashboardPageContextProvider>
    );
}
