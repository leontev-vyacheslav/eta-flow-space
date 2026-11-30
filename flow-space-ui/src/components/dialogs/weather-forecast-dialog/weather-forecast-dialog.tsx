import type { IPopupOptions } from 'devextreme-react/popup';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Popup as PopupRef } from 'devextreme-react/popup';
import { AppDataProvider, useAppData } from '../../../contexts/app-data/app-data';
import { SharedAreaProvider } from '../../../contexts/shared-area';
import { AdditionalMenuIcon, RefreshIcon } from '../../../constants/app-icons';
import type { DeviceModel } from '../../../models/flows/device-model';
import type { MenuItemModel } from '../../../models/menu-item-model';
import type { WeatherForecastModel } from '../../../models/weather-forecast-model';
import { useScreenSize } from '../../../utils/media-query';
import AppModalPopup from '../app-modal-popup/app-modal-popup';
import { RootDialogService } from '../root-dialog-service';
import { AppDialogTitle } from '../app-dialog-title/app-dialog-title';
import { getQuickGuid } from '../../../utils/uuid';
import { WeatherForecastContent } from './weather-forecast-content';

type WeatherForecastDialogParams = {
    device: Pick<DeviceModel, 'id' | 'name' | 'objectLocation'>;
};

const WeatherForecastDialog = ({ device, ...props }: Pick<IPopupOptions, 'onHidden'> & WeatherForecastDialogParams) => {
    const objectLocationId = device.objectLocation?.id;
    const { getWeatherForecastAsync } = useAppData();
    const { isXSmall, isSmall } = useScreenSize();
    const isCompact = isXSmall || isSmall;
    const popupRef = useRef<PopupRef>(null);
    const [refreshToken, setRefreshToken] = useState(getQuickGuid());
    const [forecast, setForecast] = useState<WeatherForecastModel>();
    const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
    const [dialogSize, setDialogSize] = useState<Pick<IPopupOptions, 'width' | 'height'>>(() => {
        try {
            const size = JSON.parse(localStorage.getItem('weatherForecastDialogSize') ?? 'null');
            if (Number.isFinite(size?.width) && size.width > 0 && Number.isFinite(size?.height) && size.height > 0) {
                return { width: size.width, height: size.height };
            }
        } catch {
            // Ignore malformed saved dimensions and use the initial size.
        }
        return { width: 640, height: 480 };
    });

    const refreshForecast = useCallback(() => {
        setLoadState('loading');
        setRefreshToken(getQuickGuid());
    }, []);

    const menuItems = useMemo<MenuItemModel[]>(() => [
        {
            icon: () => <AdditionalMenuIcon size={20} color='black' />,
            items: [
                {
                    icon: () => <RefreshIcon size={20} />,
                    text: 'Обновить...',
                    disabled: loadState === 'loading',
                    onClick: refreshForecast
                }
            ]
        }
    ], [loadState, refreshForecast]);

    useEffect(() => {
        let cancelled = false;
        const forecastRequest = objectLocationId === undefined
            ? Promise.resolve(undefined)
            : getWeatherForecastAsync(objectLocationId, true);

        forecastRequest.then(result => {
            if (cancelled) {
                return;
            }
            if (result) {
                setForecast(result);
                setLoadState('ready');
            } else {
                setLoadState('error');
            }
        }).catch(() => {
            if (!cancelled) {
                setLoadState('error');
            }
        });

        return () => { cancelled = true; };
    }, [getWeatherForecastAsync, objectLocationId, refreshToken]);

    return (
        <AppModalPopup
            ref={popupRef}
            wrapperAttr={{ class: 'app-popup weather-forecast-popup' }}
            title='Прогноз погоды'
            titleRender={() => <AppDialogTitle
                title='Прогноз погоды'
                device={device}
                menuItems={menuItems}
                onClose={() => { popupRef.current?.instance.hide(); }}
            />}
            showCloseButton={false}
            width={isCompact ? '95%' : dialogSize.width}
            height={isCompact ? '80%' : dialogSize.height}
            maxWidth='95%'
            maxHeight='95%'
            dragEnabled={!isCompact}
            resizeEnabled={!isCompact}
            onWidthChange={(width) => {
                if (!isCompact) {
                    setDialogSize(size => ({ ...size, width }));
                }
            }}
            onHeightChange={(height) => {
                if (!isCompact) {
                    setDialogSize(size => ({ ...size, height }));
                }
            }}
            onResizeEnd={(e) => {
                if (!isCompact) {
                    localStorage.setItem('weatherForecastDialogSize', JSON.stringify({
                        width: e.width,
                        height: e.height
                    }));
                }
            }}
            hideOnOutsideClick
            {...props}
        >
            <WeatherForecastContent forecast={forecast} loading={loadState === 'loading'} error={loadState === 'error'} onRetry={refreshForecast} />
        </AppModalPopup>
    );
};

class WeatherForecastDialogService extends RootDialogService {
    protected readonly dialogId: string = 'weather-forecast-dialog-root';

    public show(params: WeatherForecastDialogParams) {
        super.show(() => {
            this.root!.render(
                <SharedAreaProvider>
                    <AppDataProvider>
                        <WeatherForecastDialog {...params} onHidden={() => { this.hide(); }} />
                    </AppDataProvider>
                </SharedAreaProvider>
            );
        });
    }
}

export const weatherForecastService = new WeatherForecastDialogService();
