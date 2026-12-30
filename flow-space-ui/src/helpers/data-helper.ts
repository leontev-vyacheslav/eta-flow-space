export type PropertiesChainValuePairModel = {
    propertiesChain: string;
    value: any;
    arrayIndex?: number;
}

export type SchemaTypeInfoModel = {
    typeName: string,
    unit?: string;
    label?: string;
    formatting?: any;
    ui?: any;
    isEnum?: boolean;
};

export type SchemaTypeInfoPropertiesChainModel = {
    typeInfo?: SchemaTypeInfoModel;
    propertiesChainValuePair: PropertiesChainValuePairModel
}

export function sortSchemaPropertiesByOrder(properties: SchemaTypeInfoPropertiesChainModel[]): SchemaTypeInfoPropertiesChainModel[] {
    return [...properties].sort((left, right) => {
        const leftValue = left.typeInfo?.ui?.order;
        const rightValue = right.typeInfo?.ui?.order;
        const leftOrder = typeof leftValue === 'number' && Number.isFinite(leftValue) ? leftValue : Infinity;
        const rightOrder = typeof rightValue === 'number' && Number.isFinite(rightValue) ? rightValue : Infinity;
        if (leftOrder === rightOrder) {
            return 0;
        }
        return leftOrder < rightOrder ? -1 : 1;
    });
}

export function getKeyValuePairs(data: any): PropertiesChainValuePairModel[] {
    const propertiesChainValuePairs: PropertiesChainValuePairModel[] = [];

    const collectKeyValuePairs = (data: any, s: string = '', arrayIndex?: number) => {
        Object.keys(data).forEach(k => {
            const value = data[k];
            if (Array.isArray(value)) {
                value.forEach((_, i) => {
                    const vv = value[i];
                    if (typeof vv === 'object' && vv !== null) {
                        collectKeyValuePairs(vv, `${s}${k}[${i}].`, i);
                    }
                });
            } else if (typeof value === 'object' && value !== null) {
                collectKeyValuePairs(value, `${s}${k}.`, arrayIndex);
            } else {
                propertiesChainValuePairs.push({ propertiesChain: `${s}${k}`, value: value, arrayIndex: arrayIndex });
            }
        });
    };

    collectKeyValuePairs(data);

    return propertiesChainValuePairs;
}

const PRIMITIVE_TYPES = new Set(['number', 'integer', 'string', 'boolean']);

export const getSchemaTypeInfo = (propertiesChain: string, subschema: any, schema?: any): SchemaTypeInfoModel | undefined => {
    if (!subschema || !subschema.properties) {
        return undefined
    };

    // eslint-disable-next-line prefer-const
    let [propName, ...restProps] = propertiesChain.split('.');
    const restChain = restProps.join('.');
    propName = propName.split('[')[0];
    const prop = subschema.properties[propName];
    if (prop) {
        schema = schema || subschema;
        if (PRIMITIVE_TYPES.has(prop.type)) {
            return { typeName: prop.type, unit: prop.unit, formatting: prop.formatting, label: prop.label, ui: prop.ui };
        } else if (prop.type === 'array') {
            const typeRef = prop.items.$ref;
            if (typeRef) {
                const typeName = typeRef.split("/").pop();
                const objectSchema = schema.$defs[typeName];
                if (restChain) {
                    return getSchemaTypeInfo(restChain, objectSchema, schema)
                }
            } else {
                return {
                    typeName: prop.items.type,
                    unit: prop.items.unit,
                    formatting: prop.items.formatting,
                };
            }
        } else if (!prop.type && prop.$ref) {
            const typeRef = prop.$ref;
            const typeName = typeRef.split("/").pop();
            const objectSchema = schema.$defs[typeName];
            if (restChain) {
                return getSchemaTypeInfo(restChain, objectSchema, schema)
            } else {
                const isEnum = !!schema.$defs[typeName] && !!schema.$defs[typeName].enum;
                return {
                    typeName: typeName,
                    unit: prop.unit,
                    formatting: prop.formatting,
                    label: prop.label,
                    ui: prop.ui,
                    isEnum: isEnum
                };
            }
        }
    }
};

