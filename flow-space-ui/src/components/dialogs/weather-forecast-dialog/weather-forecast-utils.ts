import type { OpenWeatherForecastItemModel } from '../../../models/weather-forecast-model';

export type WeatherForecastDay = {
    key: string;
    label: string;
    dateLabel: string;
    fullLabel: string;
    isToday: boolean;
    items: OpenWeatherForecastItemModel[];
};

export const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

export function formatForecastNumber(value: unknown, maximumFractionDigits = 1): string {
    return isFiniteNumber(value) ? new Intl.NumberFormat('ru-RU', { maximumFractionDigits, useGrouping: false }).format(value) : '—';
}

export function formatForecastTemperature(value: unknown): string {
    if (!isFiniteNumber(value)) {
        return '—';
    }
    const rounded = Math.sign(value) * Math.round(Math.abs(value));
    return `${rounded < 0 ? '−' : rounded > 0 ? '+' : ''}${Math.abs(rounded)}°`;
}

export function formatForecastProbability(value: unknown): string {
    return isFiniteNumber(value) && value >= 0 && value <= 1 ? `${Math.round(value * 100)}%` : '—';
}

export function getForecastPrecipitation(item: OpenWeatherForecastItemModel): number | undefined {
    const values = [item.rain?.['3h'], item.snow?.['3h']];
    if (values.some(value => value !== undefined && (!isFiniteNumber(value) || value < 0))) {
        return undefined;
    }
    // OpenWeather omits rain/snow fields when the phenomenon does not occur.
    return (values[0] ?? 0) + (values[1] ?? 0);
}

export function getForecastWindDirection(degrees: unknown): { label: string; rotation: number } | undefined {
    if (!isFiniteNumber(degrees)) {
        return undefined;
    }
    const normalized = ((degrees % 360) + 360) % 360;
    const directions = ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'];
    // The label names the source; the arrow points where the air is moving.
    return { label: directions[Math.round(normalized / 45) % 8], rotation: (normalized + 180) % 360 };
}

const objectDate = (timestamp: number, offset: number) => new Date((timestamp + offset) * 1000);

export function formatForecastTime(timestamp: number, offset: number): string {
    return new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(objectDate(timestamp, offset));
}

export function formatForecastUpdatedAt(value: string | Date, offset: number): string {
    const timestamp = value instanceof Date ? value.getTime() : new Date(value).getTime();
    if (!Number.isFinite(timestamp)) {
        return '—';
    }
    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })
        .format(new Date(timestamp + offset * 1000));
}

export function formatForecastTimezone(offset: number): string {
    const minutes = Math.round(Math.abs(offset) / 60);
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    return offset === 0 ? 'UTC' : `UTC${offset < 0 ? '−' : '+'}${hours}${remainder ? `:${String(remainder).padStart(2, '0')}` : ''}`;
}

export function getForecastDays(items: OpenWeatherForecastItemModel[], offset: number, now = new Date()): WeatherForecastDay[] {
    const today = objectDate(now.getTime() / 1000, offset).toISOString().slice(0, 10);
    const tomorrow = objectDate(now.getTime() / 1000 + 86400, offset).toISOString().slice(0, 10);
    const days = new Map<string, WeatherForecastDay>();
    const sorted = items.filter(item => isFiniteNumber(item.dt) && Number.isFinite(objectDate(item.dt, offset).getTime()))
        .slice().sort((a, b) => a.dt - b.dt);

    for (const item of sorted) {
        const date = objectDate(item.dt, offset);
        const key = date.toISOString().slice(0, 10);
        if (!days.has(key)) {
            const weekday = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', timeZone: 'UTC' }).format(date);
            days.set(key, {
                key,
                isToday: key === today,
                label: key === today ? 'Сегодня' : key === tomorrow ? 'Завтра' : weekday.charAt(0).toLocaleUpperCase('ru-RU') + weekday.slice(1),
                dateLabel: new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(date),
                fullLabel: new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(date),
                items: []
            });
        }
        days.get(key)!.items.push(item);
    }
    return [...days.values()];
}
