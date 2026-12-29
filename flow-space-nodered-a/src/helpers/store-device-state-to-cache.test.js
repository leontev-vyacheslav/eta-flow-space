const assert = require('node:assert/strict');
const test = require('node:test');
const { storeDeviceStateToCacheAsync } = require('./store-device-state-to-cache');

function setup(isEnabled) {
    const devices = [
        { id: 1, code: 'disabled-meter', flow: { uid: 'tab' }, isEnabled, settings: { stateTtl: 10 } },
        { id: 2, code: 'enabled-meter', flow: { uid: 'tab' }, isEnabled: true, settings: { stateTtl: 5 } },
    ];
    const calls = [];
    const redis = {
        sMembers: async () => ['1', '2'],
        multi: () => ({ get() {}, exec: async () => devices.map(device => JSON.stringify(device)) }),
        set: async (...args) => { calls.push(args); },
    };
    return { global: { get: () => redis }, calls, devices };
}

test('a disabled device skips Redis storage without losing its registration', async () => {
    const fixture = setup(false);
    await storeDeviceStateToCacheAsync(fixture.global, 'disabled-meter', { timestamp: 123 }, 'tab');
    assert.deepEqual(fixture.calls, []);
});

for (const flag of [true, undefined]) {
    test(`enabled and pre-migration metadata keep state storage working (${flag})`, async () => {
        const fixture = setup(flag);
        await storeDeviceStateToCacheAsync(fixture.global, 'disabled-meter', { timestamp: 123 }, 'tab');
        assert.deepEqual(fixture.calls, [['deviceState:1', '{"timestamp":123}', { EX: 600 }]]);
    });
}

test('legacy flow indexes stay stable when the first device is disabled', async () => {
    const fixture = setup(false);
    await storeDeviceStateToCacheAsync(fixture.global, 'tab', { timestamp: 123 }, 0);
    assert.deepEqual(fixture.calls, []);
    await storeDeviceStateToCacheAsync(fixture.global, 'tab', { timestamp: 123 }, 1);
    assert.deepEqual(fixture.calls, [['deviceState:2', '{"timestamp":123}', { EX: 300 }]]);
});

test('disabled devices still reject the wrong flow and unknown device codes', async () => {
    const fixture = setup(false);
    await assert.rejects(storeDeviceStateToCacheAsync(fixture.global, 'disabled-meter', {}, 'other-tab'), /belongs to flow/);
    await assert.rejects(storeDeviceStateToCacheAsync(fixture.global, 'missing', {}, 'tab'), /not in the device cache/);
    assert.deepEqual(fixture.calls, []);
});

test('re-enabling the same cached device resumes storage under the same ID', async () => {
    const fixture = setup(false);
    await storeDeviceStateToCacheAsync(fixture.global, 'disabled-meter', { timestamp: 123 }, 'tab');
    fixture.devices[0].isEnabled = true;
    await storeDeviceStateToCacheAsync(fixture.global, 'disabled-meter', { timestamp: 124 }, 'tab');
    assert.deepEqual(fixture.calls, [['deviceState:1', '{"timestamp":124}', { EX: 600 }]]);
});
