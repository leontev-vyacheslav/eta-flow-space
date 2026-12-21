const assert = require('node:assert/strict');
const test = require('node:test');
const { mapWeatherToState } = require('./get-weather-state-from-cache');

test('absent cached weather stays absent', () => {
    assert.equal(mapWeatherToState(undefined), undefined);
    assert.equal(mapWeatherToState(null), undefined);
});

test('maps selected weather fields without modifying the provider response', () => {
    const cached = Object.freeze({
        main: Object.freeze({ temp: 0, pressure: 1008, humidity: 94, feels_like: -4 }),
        weather: Object.freeze([
            Object.freeze({ description: 'пасмурно', icon: '04d', id: 804, main: 'Clouds' }),
            Object.freeze({ description: 'ясно', icon: '01d' }),
        ]),
        wind: Object.freeze({ speed: 0, deg: 0, gust: 12.47, extra: true }),
        clouds: Object.freeze({ all: 100 }),
    });
    const expected = {
        temp: 0, pressure: 1008, humidity: 94,
        description: 'пасмурно', icon: '04d',
        wind: { speed: 0, deg: 0, gust: 12.47 },
    };
    const first = mapWeatherToState(cached);
    assert.deepEqual(first, expected);
    assert.notStrictEqual(first.wind, cached.wind);
    first.wind.speed = 99;
    assert.deepEqual(mapWeatherToState(cached), expected);
    assert.equal(cached.wind.speed, 0);
});

test('optional numbers preserve finite values and turn invalid values into null', () => {
    for (const value of [0, -5, 12.5, undefined, null, NaN, Infinity, -Infinity, '0', false]) {
        const expected = typeof value === 'number' && Number.isFinite(value) ? value : null;
        const weather = mapWeatherToState({
            main: { temp: -8, pressure: value, humidity: value },
            wind: { speed: value, deg: value, gust: value },
        });
        assert.deepEqual(weather, {
            temp: -8, pressure: expected, humidity: expected,
            wind: value === undefined
                ? { speed: null, deg: null }
                : { speed: expected, deg: expected, gust: expected },
        });
    }
});

test('missing and malformed condition metadata stay optional and only the first condition is used', () => {
    for (const weather of [undefined, null, {}, [], [null], ['Clouds'],
        [{ description: 42, icon: false }], [{ description: ' ', icon: '' }],
        [null, { description: 'ясно', icon: '01d' }]]) {
        assert.deepEqual(mapWeatherToState({ main: { temp: 0 }, weather }), {
            temp: 0, pressure: null, humidity: null,
        });
    }
    assert.deepEqual(mapWeatherToState({ main: { temp: 0 }, weather: [{ description: ' пасмурно ' }] }), {
        temp: 0, pressure: null, humidity: null, description: ' пасмурно ',
    });
    assert.deepEqual(mapWeatherToState({ main: { temp: 0 }, weather: [{ icon: '04d' }] }), {
        temp: 0, pressure: null, humidity: null, icon: '04d',
    });
});

test('wind stays absent unless it is an object, and missing gust stays absent', () => {
    for (const wind of [undefined, null, [], 0, 'wind']) {
        assert.deepEqual(mapWeatherToState({ main: { temp: 0 }, wind }), {
            temp: 0, pressure: null, humidity: null,
        });
    }
    assert.deepEqual(mapWeatherToState({ main: { temp: 0 }, wind: {} }).wind, {
        speed: null, deg: null,
    });
    assert.deepEqual(mapWeatherToState({ main: { temp: 0 }, wind: { speed: 0, deg: 0 } }).wind, {
        speed: 0, deg: 0,
    });
});
