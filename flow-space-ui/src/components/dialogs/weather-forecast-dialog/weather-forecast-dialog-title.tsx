import { Popup as PopupRef } from 'devextreme-react/popup';
import { CloseIcon } from '../../../constants/app-icons';
import { selectIsAdmin } from '../../../contexts/auth-selectors';
import { useAuthStore } from '../../../contexts/auth-store';
import type { DeviceModel } from '../../../models/flows/device-model';
import type { MenuItemModel } from '../../../models/menu-item-model';
import { MainMenu } from '../../menu/main-menu/main-menu';

export const WeatherForecastDialogTitle = ({ device, popupRef, menuItems }: {
    device?: Pick<DeviceModel, 'id' | 'name'>;
    popupRef: React.RefObject<PopupRef | null>;
    menuItems: MenuItemModel[];
}) => {
    const isAdmin = useAuthStore(selectIsAdmin);

    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '0 8px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <span style={{ fontSize: '20px', fontWeight: 500 }}>Прогноз погоды</span>
                {device &&
                    <span style={{ fontSize: '12px', color: 'rgb(118, 118, 118)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {device.name + (isAdmin ? ` [${device.id}]` : '')}
                    </span>}
            </div>
            <div style={{ display: 'flex', flexShrink: 0 }}>
                <MainMenu items={menuItems} />
                <MainMenu items={[{
                    icon: () => <CloseIcon size={20} color='black' aria-label='Закрыть' />,
                    onClick: () => {
                        popupRef.current?.instance.hide();
                    }
                }]} />
            </div>
        </div>
    );
};
