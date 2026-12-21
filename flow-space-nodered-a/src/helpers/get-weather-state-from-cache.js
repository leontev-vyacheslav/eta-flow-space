const { getWeatherFromCacheAsync } = require('./get-weather-from-cache');

/** Map validated metric weather to the optional device-state weather object. */
function mapWeatherToState(cachedWeather) {
    if (!cachedWeather) {
        return undefined;
    }

    const weatherNumber = (value) => typeof value === 'number' && Number.isFinite(value) ? value : null;
    const weather = {
        temp: cachedWeather.main.temp, // External air temperature, °C; PLC readings stay unchanged.
        pressure: weatherNumber(cachedWeather.main.pressure), // Atmospheric pressure at sea level, hPa.
        humidity: weatherNumber(cachedWeather.main.humidity), // Relative humidity, %.
    };
    const condition = Array.isArray(cachedWeather.weather) ? cachedWeather.weather[0] : undefined;
    if (typeof condition?.description === 'string' && condition.description.trim() !== '') {
        weather.description = condition.description; // Localized weather description.
    }
    if (typeof condition?.icon === 'string' && condition.icon.trim() !== '') {
        weather.icon = condition.icon; // Provider weather icon code, including day/night suffix.
    }
    if (cachedWeather.wind && typeof cachedWeather.wind === 'object' && !Array.isArray(cachedWeather.wind)) {
        weather.wind = {
            speed: weatherNumber(cachedWeather.wind.speed), // Wind speed, m/s.
            deg: weatherNumber(cachedWeather.wind.deg), // Direction the wind blows from, degrees.
        };
        if (cachedWeather.wind.gust !== undefined) {
            weather.wind.gust = weatherNumber(cachedWeather.wind.gust); // Wind gust speed, m/s.
        }
    }
    return weather;
}

/** Read and map weather without letting an optional cache failure block state storage. */
async function getWeatherStateFromCacheAsync(global, deviceCode, flowUid, node) {
    try {
        const cachedWeather = await getWeatherFromCacheAsync(global, deviceCode, flowUid);
        return mapWeatherToState(cachedWeather);
    } catch (error) {
        node.warn('Weather cache unavailable; storing device state without weather');
        return undefined;
    }
}

module.exports = { mapWeatherToState, getWeatherStateFromCacheAsync };
