const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { getWeatherStateFromCacheAsync } = require('../flow-space-nodered-a/src/helpers/get-weather-from-cache');
const { storeDeviceStateToCacheAsync } = require('../flow-space-nodered-a/src/helpers/store-device-state-to-cache');

const root = path.resolve(__dirname, '..');
const nodes = JSON.parse(fs.readFileSync(path.join(__dirname, 'flows.json'), 'utf8'));
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const Ajv2020 = require(path.join(root, 'flow-space-ui/node_modules/ajv/dist/2020')).default;
const ajv = new Ajv2020({ strict: false, allErrors: true });
const rooms = ['14', '23'].map((model, index) => {
    const code = `comfort-${model}-boiler-room`;
    const tab = nodes.find((node) => node.type === 'tab' && node.label === code);
    assert(tab, `Missing ${code} tab`);
    const children = nodes.filter((node) => node.z === tab.id);
    const collector = children.find((node) => node.name === 'collect-device-state');
    const schema = JSON.parse(fs.readFileSync(path.join(root, `flow-space-statics/devices/${code}/data-schema.json`), 'utf8'));
    return {
        code, tab, children, collector, id: 101 + index, locationId: 501 + index,
        collect: new AsyncFunction('msg', 'global', 'node', collector.func),
        validate: ajv.compile(schema),
    };
});

function fixture() {
    const entries = new Map();
    const reads = [];
    const writes = [];
    const warnings = [];
    for (const [index, room] of rooms.entries()) {
        entries.set(`device:${room.id}`, JSON.stringify({
            id: room.id, code: room.code, flow: { uid: room.tab.id },
            objectLocationId: room.locationId, settings: { stateTtl: 10 }, isEnabled: true,
        }));
        entries.set(`weather:location:${room.locationId}`, JSON.stringify({
            provider: 'openweather', units: 'metric', objectLocationId: room.locationId,
            data: {
                cod: 200, main: { temp: index === 0 ? 0 : -12, pressure: 1000, humidity: 75 },
                weather: [{ description: index === 0 ? 'небольшой дождь' : 'пасмурно', icon: '04d' }],
                wind: { speed: 0, deg: 0, gust: 2 },
            },
        }));
    }
    const redis = {
        async sMembers(key) {
            assert.equal(key, 'device:ids');
            return rooms.map((room) => String(room.id));
        },
        multi() {
            const keys = [];
            return {
                get(key) { keys.push(key); return this; },
                async exec() { return keys.map((key) => entries.get(key) ?? null); },
            };
        },
        async get(key) {
            reads.push(key);
            return entries.get(key) ?? null;
        },
        async set(key, value, options) {
            writes.push({ key, value: JSON.parse(value), options });
            entries.set(key, value);
        },
    };
    const global = {
        get: (name) => name === 'redisClient' ? redis : name === 'helpers' ? {
            getWeatherStateFromCacheAsync, storeDeviceStateToCacheAsync,
        } : undefined,
    };
    const run = (room, flowUid = room.tab.id) => room.collect({ payload: { fakePlcReading: 999 } }, global, {
        path: `${flowUid}/${room.collector.id}`, warn: (message) => warnings.push(message),
    });
    return { entries, reads, writes, warnings, redis, global, run };
}

test('both tabs use independent weather and collector schedules with inactive debug output', () => {
    assert.equal(new Set(nodes.map((node) => node.id)).size, nodes.length);
    for (const room of rooms) {
        assert.equal(room.tab.disabled, false);
        const timer = room.children.find((node) => node.type === 'inject');
        assert.equal(timer.repeat, '60');
        assert.equal(timer.onceDelay, '5');
        assert.equal(timer.once, true);
        assert.deepEqual(timer.wires, [[room.collector.id]]);
        const weather = room.children.find((node) => node.name.endsWith('-weather'));
        assert.equal(weather.type, 'subflow:00a0617d2752349c');
        assert.deepEqual(weather.wires, [[]]);
        assert.deepEqual(Object.fromEntries(weather.env.map((entry) => [entry.name, entry.value])), {
            INTERVAL: '600', DEVICE_CODE: room.code,
        });
        const debug = room.children.find((node) => node.type === 'debug');
        assert.equal(debug.active, false);
        assert.equal(debug.complete, 'deviceState');
        assert.deepEqual(room.collector.wires, [[debug.id]]);
    }
});

test('both collectors store only their own timestamp and weather, preserving zero and negative values', async () => {
    const f = fixture();
    for (const [index, room] of rooms.entries()) {
        const before = Date.now();
        const out = await f.run(room);
        assert(out.deviceState.timestamp >= before && out.deviceState.timestamp <= Date.now());
        assert.equal(out.deviceState.weather.temp, index === 0 ? 0 : -12);
        assert.equal(out.deviceState.weather.wind.speed, 0);
        assert.equal(out.deviceState.weather.wind.deg, 0);
        assert.equal(out.deviceState.weather.description, index === 0 ? 'небольшой дождь' : 'пасмурно');
        assert.deepEqual(Object.keys(out.deviceState).sort(), ['timestamp', 'weather']);
        assert.equal(f.writes[index].key, `deviceState:${room.id}`);
        assert.deepEqual(f.writes[index].options, { EX: 600 });
        assert(room.validate({ isConnected: true, ...out.deviceState }), JSON.stringify(room.validate.errors));
    }
    assert.deepEqual(f.reads, rooms.map((room) => `weather:location:${room.locationId}`));
    assert.deepEqual(f.warnings, []);
});

test('missing or malformed optional weather still permits timestamp storage', async () => {
    for (const value of [undefined, 'not JSON', '{"provider":"unknown"}']) {
        const f = fixture();
        for (const room of rooms) {
            if (value === undefined) {
                f.entries.delete(`weather:location:${room.locationId}`);
            } else {
                f.entries.set(`weather:location:${room.locationId}`, value);
            }
            const state = (await f.run(room)).deviceState;
            assert.deepEqual(Object.keys(state), ['timestamp']);
            assert(room.validate({ isConnected: true, ...state }));
        }
        assert.equal(f.writes.length, 2);
        assert.deepEqual(f.warnings, []);
    }
});

test('optional weather-cache errors warn without blocking state storage', async () => {
    const f = fixture();
    f.redis.get = async () => { throw new Error('fixture weather cache unavailable'); };
    for (const room of rooms) {
        assert.deepEqual(Object.keys((await f.run(room)).deviceState), ['timestamp']);
    }
    assert.equal(f.writes.length, 2);
    assert.equal(f.warnings.length, 2);
});

test('wrong tab ownership and missing devices reject persistence without writing to either room', async () => {
    for (const room of rooms) {
        const f = fixture();
        const other = rooms.find((candidate) => candidate !== room);
        await assert.rejects(f.run(room, other.tab.id), /belongs to flow/);
        assert.equal(f.writes.length, 0);
        f.entries.delete(`device:${room.id}`);
        await assert.rejects(f.run(room), /not in the device cache/);
        assert.equal(f.writes.length, 0);
    }
});

test('disabled devices preserve their existing state and the other room can still collect', async () => {
    const f = fixture();
    const disabled = rooms[0];
    const metadata = JSON.parse(f.entries.get(`device:${disabled.id}`));
    metadata.isEnabled = false;
    f.entries.set(`device:${disabled.id}`, JSON.stringify(metadata));
    f.entries.set(`deviceState:${disabled.id}`, '{"timestamp":123}');
    await f.run(disabled);
    assert.equal(f.entries.get(`deviceState:${disabled.id}`), '{"timestamp":123}');
    assert.equal(f.writes.length, 0);
    await f.run(rooms[1]);
    assert.equal(f.writes.length, 1);
    assert.equal(f.writes[0].key, `deviceState:${rooms[1].id}`);
});

test('storage failures propagate instead of returning a successful debug message', async () => {
    const f = fixture();
    f.redis.set = async () => { throw new Error('fixture state write failed'); };
    for (const room of rooms) {
        await assert.rejects(f.run(room), /fixture state write failed/);
    }
    assert.equal(f.writes.length, 0);
});
