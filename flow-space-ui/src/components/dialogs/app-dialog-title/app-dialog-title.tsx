import type { ReactNode } from 'react';
import { CloseIcon } from '../../../constants/app-icons';
import { selectIsAdmin } from '../../../contexts/auth-selectors';
import { useAuthStore } from '../../../contexts/auth-store';
import type { DeviceModel } from '../../../models/flows/device-model';
import type { MenuItemModel } from '../../../models/menu-item-model';
import { MainMenu } from '../../menu/main-menu/main-menu';

import './app-dialog-title.scss';

export type AppDialogTitleProps = {
    title: string;
    device?: Pick<DeviceModel, 'id' | 'name'>;
    fallbackSubtitle?: string;
    menuItems: MenuItemModel[];
    onClose: () => void;
    actions?: ReactNode;
    children?: ReactNode;
};

export const AppDialogTitle = ({ title, device, fallbackSubtitle, menuItems, onClose, actions, children }: AppDialogTitleProps) => {
    const isAdmin = useAuthStore(selectIsAdmin);
    const subtitle = device ? device.name + (isAdmin ? ` [${device.id}]` : '') : fallbackSubtitle;

    return (
        <div className='app-dialog-title'>
            <div className='app-dialog-title-text'>
                <span className='app-dialog-title-caption'>{title}</span>
                {subtitle && <span className='app-dialog-title-subtitle'>{subtitle}</span>}
                {children}
            </div>
            <div className='app-dialog-title-actions'>
                {actions && <div className='app-dialog-title-extra-actions'>{actions}</div>}
                <MainMenu items={menuItems} />
                <MainMenu items={[{
                    icon: () => <CloseIcon size={20} color='black' aria-label='Закрыть' />,
                    onClick: onClose
                }]} />
            </div>
        </div>
    );
};
