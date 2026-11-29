export interface OpenWeatherConditionModel {
    id: number;
    main?: string;
    description?: string;
    icon?: string;
}

export interface OpenWeatherForecastItemModel {
    dt: number;
    dt_txt: string;
    main: {
        temp: number;
        feels_like?: number;
        pressure?: number;
        humidity?: number;
        [key: string]: unknown;
    };
    weather?: OpenWeatherConditionModel[];
    wind?: { speed?: number; deg?: number; gust?: number; [key: string]: unknown };
    pop?: number;
    rain?: { '3h'?: number };
    snow?: { '3h'?: number };
    [key: string]: unknown;
}

// Keep provider fields that are not displayed yet.
export interface OpenWeatherForecastModel {
    cod: string;
    cnt: number;
    list: OpenWeatherForecastItemModel[];
    city: { timezone: number; [key: string]: unknown };
    [key: string]: unknown;
}

export interface WeatherForecastModel {
    objectLocationId: number;
    fetchedAt: string | Date;
    stale: boolean;
    data: OpenWeatherForecastModel;
}
