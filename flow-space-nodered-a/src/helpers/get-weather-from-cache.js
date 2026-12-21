const { getDeviceFromCacheAsync } = require('./get-device-from-cache');

/**
 * Read the current, unexpired metric weather response for a device's location.
 * Missing/malformed entries return undefined. Redis errors propagate so a collector
 * can warn and continue storing its PLC measurements without optional weather.
 */
async function getWeatherFromCacheAsync(global, deviceCode, flowUid) {
    const device = await getDeviceFromCacheAsync(global, deviceCode);
    if (!device || (flowUid !== undefined && device.flow?.uid !== flowUid) ||
        !Number.isInteger(device.objectLocationId) || device.objectLocationId <= 0) {
        return undefined;
    }

    const raw = await global.get('redisClient').get(`weather:location:${device.objectLocationId}`);
    if (!raw) {
        return undefined;
    }

    let cached;
    try {
        cached = JSON.parse(raw);
    } catch (error) {
        return undefined;
    }
    if (cached?.provider !== 'openweather' || cached.units !== 'metric' ||
        cached.objectLocationId !== device.objectLocationId || cached.data?.cod !== 200 ||
        typeof cached.data?.main?.temp !== 'number' || !Number.isFinite(cached.data.main.temp)) {
        return undefined;
    }

    return cached.data;
}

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

module.exports = {
    getWeatherFromCacheAsync,
    mapWeatherToState,
    getWeatherStateFromCacheAsync,
};
