import { useMemo, useState } from 'react';
import { ScrollView } from 'devextreme-react/scroll-view';
import { LoadIndicator } from 'devextreme-react/load-indicator';
import type { WeatherForecastModel } from '../../../models/weather-forecast-model';
import { WeatherForecastItem } from './weather-forecast-item';
import { formatForecastTimezone, formatForecastUpdatedAt, getForecastDays, isFiniteNumber } from './weather-forecast-utils';

import './weather-forecast-dialog.scss';

type WeatherForecastContentProps = {
    forecast?: WeatherForecastModel;
    loading: boolean;
    error: boolean;
    onRetry: () => void;
};

export function WeatherForecastContent({ forecast, loading, error, onRetry }: WeatherForecastContentProps) {
    const [selectedDayKey, setSelectedDayKey] = useState<string>();
    const timezoneOffset = isFiniteNumber(forecast?.data.city.timezone) ? forecast.data.city.timezone : 0;
    const days = useMemo(() => getForecastDays(forecast?.data.list ?? [], timezoneOffset), [forecast, timezoneOffset]);
    const selectedDay = days.find(day => day.key === selectedDayKey) ?? days.find(day => day.isToday) ?? days[0];

    const retryButton = <button className='weather-forecast-retry' type='button' disabled={loading} onClick={onRetry}>Повторить</button>;

    return (
        <div className='weather-forecast-content' aria-busy={loading}>
            {forecast &&
                <div className='weather-forecast-metadata'>
                    <span>Обновлено {formatForecastUpdatedAt(forecast.fetchedAt, timezoneOffset)}</span>
                    <span>Время объекта ({formatForecastTimezone(timezoneOffset)})</span>
                    {forecast.stale && <span className='weather-forecast-stale' role='status'>Данные устарели</span>}
                    {loading && <span role='status'>Обновление...</span>}
                </div>}

            {error &&
                <div className='weather-forecast-error' role='alert'>
                    <span>{forecast ? 'Не удалось обновить прогноз. Показаны ранее полученные данные.' : 'Не удалось получить прогноз погоды.'}</span>
                    {retryButton}
                </div>}

            {!forecast && loading ?
                <div className='weather-forecast-message' role='status'>
                    <LoadIndicator width={24} height={24} />
                    <span>Загрузка прогноза...</span>
                </div>
                : selectedDay ? <>
                    <div className='weather-forecast-days' role='group' aria-label='День прогноза'>
                        {days.map(day => (
                            <button
                                type='button'
                                className='weather-forecast-day'
                                key={day.key}
                                aria-label={day.fullLabel}
                                aria-pressed={day.key === selectedDay.key}
                                onClick={() => { setSelectedDayKey(day.key); }}>
                                <span>{day.label}</span>
                                <span className='weather-forecast-day-date'>{day.dateLabel}</span>
                            </button>
                        ))}
                    </div>
                    <div className='weather-forecast-list-container'>
                        <ScrollView
                            key={selectedDay.key}
                            className='weather-forecast-list'
                            height='100%'
                            showScrollbar='always'
                            useNative>
                            <div role='list' aria-label={`Прогноз на ${selectedDay.fullLabel}`}>
                                {selectedDay.items.map(item => <WeatherForecastItem key={item.dt} item={item} timezoneOffset={timezoneOffset} />)}
                            </div>
                        </ScrollView>
                    </div>
                    <div className='weather-forecast-footer'>Осадки: вероятность · объём за 3 ч</div>
                </> : !loading && !error && <div className='weather-forecast-message'>Прогноз пока отсутствует.</div>}
        </div>
    );
}
