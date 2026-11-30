import { SelectBox } from "devextreme-react/select-box";
import type { SchemaTypeInfoPropertiesChainModel } from "../../../helpers/data-helper";
import { AppDialogTitle, type AppDialogTitleProps } from "../app-dialog-title/app-dialog-title";
import { useGraphDialog } from "./graph-dialog-context";

type GraphDialogTitleProps = Pick<AppDialogTitleProps, 'device' | 'menuItems' | 'onClose'> & {
    schemaTypeInfos: SchemaTypeInfoPropertiesChainModel[];
};

export const GraphDialogTitle = ({ device, menuItems, onClose, schemaTypeInfos }: GraphDialogTitleProps) => {
    const { currentSchemaTypeInfoIndex, setCurrentSchemaTypeInfoIndex } = useGraphDialog();

    return (
        <AppDialogTitle
            title='График'
            device={device}
            menuItems={menuItems}
            onClose={onClose}
            actions={schemaTypeInfos.length > 1 ?
                <SelectBox
                    displayExpr={'label'}
                    valueExpr={'value'}
                    dataSource={schemaTypeInfos.map(c => ({ label: `${c.typeInfo?.ui.editor.label.text} ${c.propertiesChainValuePair.arrayIndex !== undefined ? `${c.propertiesChainValuePair.arrayIndex + 1}` : ''}`, value: c }))}
                    value={schemaTypeInfos[currentSchemaTypeInfoIndex]}
                    onValueChanged={(e) => setCurrentSchemaTypeInfoIndex(schemaTypeInfos.indexOf(e.value))}
                    dropDownOptions={{
                        width: 300
                    }}
                />
                : null}
        />
    );
};
