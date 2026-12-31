import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { getKeyValuePairs, getSchemaTypeInfo, sortSchemaPropertiesByOrder } from '../src/helpers/data-helper.ts';

test('nested weather and array values retain their full property paths', () => {
    const pairs = getKeyValuePairs({
        weather: { temp: 0, wind: { speed: 0, deg: null, gust: 10.77 } },
        boilers: [{ isWorking: false, sensors: { temperature: 40 }, inputs: [{ value: 2 }] }],
    });
    assert.deepEqual(pairs, [
        { propertiesChain: 'weather.temp', value: 0, arrayIndex: undefined },
        { propertiesChain: 'weather.wind.speed', value: 0, arrayIndex: undefined },
        { propertiesChain: 'weather.wind.deg', value: null, arrayIndex: undefined },
        { propertiesChain: 'weather.wind.gust', value: 10.77, arrayIndex: undefined },
        { propertiesChain: 'boilers[0].isWorking', value: false, arrayIndex: 0 },
        { propertiesChain: 'boilers[0].sensors.temperature', value: 40, arrayIndex: 0 },
        { propertiesChain: 'boilers[0].inputs[0].value', value: 2, arrayIndex: 0 },
    ]);
});

test('weather paths resolve schema labels and units without adding visible form editors', () => {
    const schema = JSON.parse(readFileSync(new URL('../../flow-space-statics/devices/nurlat-5-boiler-room/data-schema.json', import.meta.url), 'utf8'));
    for (const [field, unit] of Object.entries({ temp: '°C', pressure: 'гПа', humidity: '%', 'wind.speed': 'м/с', 'wind.deg': '°', 'wind.gust': 'м/с' })) {
        const info = getSchemaTypeInfo(`weather.${field}`, schema);
        assert.equal(info?.typeName, 'number');
        assert.equal(info?.unit, unit);
        assert(info?.ui.editor.label.text);
        assert.equal(info?.ui.editor.visible, false);
    }
    assert(!schema.required.includes('weather'));
    assert.deepEqual(getKeyValuePairs({ isConnected: true }), [{ propertiesChain: 'isConnected', value: true, arrayIndex: undefined }]);
});

test('weather display order follows every device schema instead of incoming state order', () => {
    const codes = ['art-city', 'chatter', 'gagarin', 'kirov', 'komarova', 'muslum-7', 'muslum-9', 'nurlat-5', 'spring1', 'spring2', 'statum', 'tsarevo2'];
    const expected = ['description', 'temp', 'humidity', 'pressure', 'wind.speed', 'wind.deg', 'wind.gust', 'icon'].map(field => `weather.${field}`);
    for (const code of codes) {
        const schema = JSON.parse(readFileSync(new URL(`../../flow-space-statics/devices/${code}-boiler-room/data-schema.json`, import.meta.url), 'utf8'));
        const pairs = getKeyValuePairs({
            timestamp: 1,
            weather: { icon: '01d', wind: { gust: null, deg: 0, speed: 0 }, pressure: null, humidity: 75, temp: 0, description: 'ясно' },
            isConnected: false,
        });
        const properties = pairs.map(pair => ({ typeInfo: getSchemaTypeInfo(pair.propertiesChain, schema), propertiesChainValuePair: pair }));
        const original = [...properties];
        const sorted = sortSchemaPropertiesByOrder(properties);
        assert.deepEqual(sorted.filter(property => property.propertiesChainValuePair.propertiesChain.startsWith('weather.')).map(property => property.propertiesChainValuePair.propertiesChain), expected, code);
        assert.deepEqual(sorted.slice(0, 2).map(property => property.propertiesChainValuePair.propertiesChain), ['isConnected', 'timestamp'], code);
        assert.deepEqual(properties, original, `${code}: input order must remain intact`);

        const partial = properties.filter(property => !['weather.icon', 'weather.wind.gust'].includes(property.propertiesChainValuePair.propertiesChain));
        assert.deepEqual(sortSchemaPropertiesByOrder(partial).filter(property => property.propertiesChainValuePair.propertiesChain.startsWith('weather.')).map(property => property.propertiesChainValuePair.propertiesChain), expected.filter(field => !['weather.icon', 'weather.wind.gust'].includes(field)), code);
    }
});

test('all device schemas put connection status and timestamp before other properties', () => {
    const devices = new URL('../../flow-space-statics/devices/', import.meta.url);
    for (const entry of readdirSync(devices, { withFileTypes: true }).filter(entry => entry.isDirectory())) {
        const schema = JSON.parse(readFileSync(new URL(`${entry.name}/data-schema.json`, devices), 'utf8'));
        const fields = Object.keys(schema.properties).filter(field => !['isConnected', 'timestamp'].includes(field)).reverse();
        const properties = [...fields, 'timestamp', 'isConnected'].map(field => ({
            typeInfo: getSchemaTypeInfo(field, schema),
            propertiesChainValuePair: { propertiesChain: field, value: null },
        })).filter(property => property.typeInfo?.ui);
        const sorted = sortSchemaPropertiesByOrder(properties);
        assert.deepEqual(sorted.slice(0, 2).map(property => property.propertiesChainValuePair.propertiesChain), ['isConnected', 'timestamp'], entry.name);
        const groups = schema.ui.groups;
        const firstGroup = [...groups].sort((left, right) => left.order - right.order)[0];
        assert.equal(schema.properties.isConnected.ui.group, firstGroup.id, entry.name);
        assert.equal(schema.properties.timestamp.ui.group, firstGroup.id, entry.name);
    }
});

test('property order accepts zero and negative values and preserves ties and unconfigured fields', () => {
    const orders = [undefined, 10, 0, 10, -10, '1', Infinity, NaN];
    const properties = orders.map((order, index) => ({
        typeInfo: { typeName: 'number', ui: { order } },
        propertiesChainValuePair: { propertiesChain: `field${index}`, value: index },
    }));
    assert.deepEqual(sortSchemaPropertiesByOrder(properties).map(property => property.propertiesChainValuePair.propertiesChain), ['field4', 'field2', 'field1', 'field3', 'field0', 'field5', 'field6', 'field7']);
    assert.deepEqual(sortSchemaPropertiesByOrder(properties.filter(property => !Number.isFinite(property.typeInfo.ui.order))), properties.filter(property => !Number.isFinite(property.typeInfo.ui.order)));
});
