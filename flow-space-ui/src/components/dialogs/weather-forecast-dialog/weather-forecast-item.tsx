import { useState } from 'react';
import { WiRaindrops } from 'react-icons/wi';
import { NextIcon } from '../../../constants/app-icons';
import type { OpenWeatherForecastItemModel } from '../../../models/weather-forecast-model';
import { WeatherForecastConditionIcon, WeatherForecastWind } from './weather-forecast-icons';
import {
    formatForecastNumber, formatForecastProbability, formatForecastTemperature,
    formatForecastTime, getForecastPrecipitation, isFiniteNumber
} from './weather-forecast-utils';

export function WeatherForecastItem({ item, timezoneOffset }: { item: OpenWeatherForecastItemModel; timezoneOffset: number }) {
    const [expanded, setExpanded] = useState(false);
    const condition = item.weather?.[0];
    const description = condition?.description?.trim();
    const weatherText = description ? description.charAt(0).toLocaleUpperCase('ru-RU') + description.slice(1) : 'Нет данных о погоде';
    const precipitation = getForecastPrecipitation(item);
    const detailId = `weather-forecast-detail-${item.dt}`;
    const time = formatForecastTime(item.dt, timezoneOffset);

    return (
        <article className='weather-forecast-item' role='listitem'>
            <button
                type='button'
                className='weather-forecast-item-button'
                aria-expanded={expanded}
                aria-controls={detailId}
                onClick={() => { setExpanded(value => !value); }}>
                <span className='weather-forecast-primary'>
                    <time dateTime={new Date(item.dt * 1000).toISOString()}>{time}</time>
                    <WeatherForecastConditionIcon condition={condition} />
                    <span className='weather-forecast-temperature'>{formatForecastTemperature(item.main?.temp)}</span>
                    <span className='weather-forecast-description'>{weatherText}</span>
                    <NextIcon className={`weather-forecast-expand${expanded ? ' is-expanded' : ''}`} aria-hidden='true' />
                </span>
                <span className='weather-forecast-secondary'>
                    <WeatherForecastWind wind={item.wind} />
                    <span className='weather-forecast-measure'>
                        <WiRaindrops className='weather-forecast-precipitation-icon' aria-hidden='true' />
                        <span>Осадки: {formatForecastProbability(item.pop)} · {formatForecastNumber(precipitation)}{precipitation !== undefined ? ' мм' : ''}</span>
                    </span>
                </span>
            </button>
            <dl id={detailId} className='weather-forecast-details' hidden={!expanded}>
                <div><dt>Ощущается</dt><dd>{formatForecastTemperature(item.main?.feels_like)}</dd></div>
                <div><dt>Влажность</dt><dd>{formatForecastNumber(item.main?.humidity, 0)}{isFiniteNumber(item.main?.humidity) ? '%' : ''}</dd></div>
                <div><dt>Давление</dt><dd>{formatForecastNumber(item.main?.pressure, 0)}{isFiniteNumber(item.main?.pressure) ? ' гПа' : ''}</dd></div>
                {isFiniteNumber(item.wind?.gust) && <div><dt>Порывы ветра</dt><dd>{formatForecastNumber(item.wind.gust)} м/с</dd></div>}
            </dl>
        </article>
    );
}
