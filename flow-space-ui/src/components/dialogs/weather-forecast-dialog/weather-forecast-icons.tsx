import type { IconType } from 'react-icons';
import { createElement } from 'react';
import {
    WiCloud, WiCloudy, WiDayCloudy, WiDayFog, WiDayRain, WiDayShowers, WiDaySnow,
    WiDaySprinkle, WiDaySunny, WiDayThunderstorm, WiDust, WiFog, WiNa,
    WiNightAltCloudy, WiNightAltRain, WiNightAltShowers, WiNightAltSnow,
    WiNightAltSprinkle, WiNightAltThunderstorm, WiNightClear, WiNightFog,
    WiRain, WiRainMix, WiShowers, WiSleet, WiSmoke, WiSnow, WiSprinkle,
    WiStrongWind, WiThunderstorm, WiTornado, WiWindDeg
} from 'react-icons/wi';
import type { OpenWeatherConditionModel, OpenWeatherForecastItemModel } from '../../../models/weather-forecast-model';
import { formatForecastNumber, getForecastWindDirection, isFiniteNumber } from './weather-forecast-utils';

function conditionIcon(condition?: OpenWeatherConditionModel): IconType {
    const id = condition?.id;
    const icon = condition?.icon;
    const variant = (day: IconType, night: IconType, neutral: IconType) => icon?.endsWith('n') ? night : icon?.endsWith('d') ? day : neutral;
    if (id !== undefined && id >= 200 && id < 300) {
        return variant(WiDayThunderstorm, WiNightAltThunderstorm, WiThunderstorm);
    }
    if (id !== undefined && id >= 300 && id < 400) {
        return variant(WiDaySprinkle, WiNightAltSprinkle, WiSprinkle);
    }
    if (id === 511 || id === 615 || id === 616) {
        return WiRainMix;
    }
    if (id !== undefined && id >= 500 && id < 600) {
        return id >= 520 ? variant(WiDayShowers, WiNightAltShowers, WiShowers) : variant(WiDayRain, WiNightAltRain, WiRain);
    }
    if (id === 611 || id === 612 || id === 613) {
        return WiSleet;
    }
    if (id !== undefined && id >= 600 && id < 700) {
        return variant(WiDaySnow, WiNightAltSnow, WiSnow);
    }
    if (id === 711) {
        return WiSmoke;
    }
    if ([731, 751, 761, 762].includes(id ?? 0)) {
        return WiDust;
    }
    if (id === 771) {
        return WiStrongWind;
    }
    if (id === 781) {
        return WiTornado;
    }
    if (id !== undefined && id >= 700 && id < 800) {
        return variant(WiDayFog, WiNightFog, WiFog);
    }
    if (id === 800 || icon?.startsWith('01')) {
        return variant(WiDaySunny, WiNightClear, WiDaySunny);
    }
    if (id === 801 || icon?.startsWith('02')) {
        return variant(WiDayCloudy, WiNightAltCloudy, WiCloud);
    }
    if (id === 802 || icon?.startsWith('03')) {
        return WiCloud;
    }
    if (id === 803 || id === 804 || icon?.startsWith('04')) {
        return WiCloudy;
    }
    return WiNa;
}

export function WeatherForecastConditionIcon({ condition }: { condition?: OpenWeatherConditionModel }) {
    return createElement(conditionIcon(condition), { className: 'weather-forecast-condition-icon', 'aria-hidden': true });
}

export function WeatherForecastWind({ wind }: { wind?: OpenWeatherForecastItemModel['wind'] }) {
    if (wind?.speed === 0) {
        return <span className='weather-forecast-measure'>Ветер: штиль</span>;
    }
    const direction = getForecastWindDirection(wind?.deg);
    return (
        <span className='weather-forecast-measure'>
            {direction && <WiWindDeg aria-hidden='true' style={{ transform: `rotate(${direction.rotation}deg)` }} />}
            <span>Ветер: {direction?.label ? `${direction.label} ` : ''}{formatForecastNumber(wind?.speed)}{isFiniteNumber(wind?.speed) ? ' м/с' : ''}</span>
        </span>
    );
}
