import assert from 'node:assert/strict';
import test from 'node:test';
import type { OpenWeatherForecastItemModel } from '../src/models/weather-forecast-model.ts';
import {
    formatForecastNumber, formatForecastProbability, formatForecastTemperature,
    formatForecastTime, formatForecastTimezone, formatForecastUpdatedAt,
    getForecastDays, getForecastPrecipitation, getForecastWindDirection
} from '../src/components/dialogs/weather-forecast-dialog/weather-forecast-utils.ts';

const item = (time: string, extras: Partial<OpenWeatherForecastItemModel> = {}): OpenWeatherForecastItemModel => ({
    dt: Date.parse(time) / 1000, dt_txt: time, main: { temp: 0 }, ...extras
});

test('forecast dates use the object offset across midnight and the year boundary', () => {
    const earlier = item('2026-12-31T20:00:00Z');
    const later = item('2026-12-31T23:00:00Z');
    const rows = [later, earlier];
    const days = getForecastDays(rows, 10800, new Date('2026-12-31T20:30:00Z'));
    assert.deepEqual(days.map(day => [day.key, day.label, day.items.length]), [['2026-12-31', 'Сегодня', 1], ['2027-01-01', 'Завтра', 1]]);
    assert.equal(formatForecastTime(later.dt, 10800), '02:00');
    assert.deepEqual(rows, [later, earlier]);
});

test('fractional offsets and negative offsets do not use the browser timezone', () => {
    assert.equal(formatForecastTime(Date.parse('2026-11-29T20:00:00Z') / 1000, 19800), '01:30');
    assert.equal(getForecastDays([item('2026-11-29T01:00:00Z')], -18000)[0].key, '2026-11-28');
    assert.equal(formatForecastTimezone(19800), 'UTC+5:30');
    assert.equal(formatForecastTimezone(-12600), 'UTC−3:30');
    assert.equal(formatForecastTimezone(0), 'UTC');
    assert.equal(formatForecastUpdatedAt('invalid', 10800), '—');
    assert.equal(formatForecastUpdatedAt(new Date('2026-11-29T00:00:00Z'), 10800), formatForecastUpdatedAt('2026-11-29T00:00:00Z', 10800));
});

test('zero temperature, humidity and precipitation remain values; absent values stay unknown', () => {
    assert.equal(formatForecastTemperature(0), '0°');
    assert.equal(formatForecastTemperature(-0.4), '0°');
    assert.equal(formatForecastTemperature(-0.5), '−1°');
    assert.equal(formatForecastTemperature(3.5), '+4°');
    assert.equal(formatForecastTemperature(undefined), '—');
    assert.equal(formatForecastNumber(0), '0');
    assert.equal(formatForecastNumber(1012, 0), '1012');
    assert.equal(formatForecastNumber(null), '—');
    assert.equal(formatForecastProbability(0), '0%');
    assert.equal(formatForecastProbability(0.75), '75%');
    assert.equal(formatForecastProbability(undefined), '—');
    assert.equal(formatForecastProbability(75), '—');
});

test('precipitation combines rain and snow; provider-omitted phenomena contribute zero', () => {
    assert.equal(getForecastPrecipitation(item('2026-11-29T12:00:00Z')), 0);
    assert.equal(getForecastPrecipitation(item('2026-11-29T12:00:00Z', { rain: { '3h': 0.2 }, snow: { '3h': 0.3 } })), 0.5);
    assert.equal(getForecastPrecipitation(item('2026-11-29T12:00:00Z', { rain: { '3h': -1 } })), undefined);
});

test('wind labels show its source and the arrow shows airflow, including north and wraparound', () => {
    assert.deepEqual(getForecastWindDirection(0), { label: 'С', rotation: 180 });
    assert.deepEqual(getForecastWindDirection(90), { label: 'В', rotation: 270 });
    assert.deepEqual(getForecastWindDirection(225), { label: 'ЮЗ', rotation: 45 });
    assert.deepEqual(getForecastWindDirection(360), { label: 'С', rotation: 180 });
    assert.deepEqual(getForecastWindDirection(-45), { label: 'СЗ', rotation: 135 });
    assert.equal(getForecastWindDirection(undefined), undefined);
});

test('empty and invalid timestamps cannot create phantom forecast dates', () => {
    assert.deepEqual(getForecastDays([], 10800), []);
    assert.deepEqual(getForecastDays([item('invalid')], 10800), []);
});
