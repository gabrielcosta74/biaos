import { useState, useEffect } from 'react';

interface DayForecast {
    date: string;
    tempMax: number;
    tempMin: number;
    weatherCode: number;
}

const WEATHER_ICONS: Record<number, string> = {
    0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
    45: '🌫️', 48: '🌫️',
    51: '🌦️', 53: '🌦️', 55: '🌧️',
    61: '🌧️', 63: '🌧️', 65: '🌧️',
    71: '🌨️', 73: '🌨️', 75: '🌨️',
    80: '🌦️', 81: '🌧️', 82: '⛈️',
    95: '⛈️', 96: '⛈️', 99: '⛈️',
};

const WEEKDAYS_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function getWeatherIcon(code: number): string {
    return WEATHER_ICONS[code] ?? '🌡️';
}

// Porto coordinates
const PORTO_LAT = 41.1579;
const PORTO_LON = -8.6291;

export function WeatherWidget() {
    const [forecast, setForecast] = useState<DayForecast[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${PORTO_LAT}&longitude=${PORTO_LON}&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=Europe/Lisbon&forecast_days=5`;

        fetch(url)
            .then(res => res.json())
            .then(data => {
                const days: DayForecast[] = data.daily.time.map((date: string, i: number) => ({
                    date,
                    tempMax: Math.round(data.daily.temperature_2m_max[i]),
                    tempMin: Math.round(data.daily.temperature_2m_min[i]),
                    weatherCode: data.daily.weather_code[i],
                }));
                setForecast(days);
                setLoading(false);
            })
            .catch(() => {
                setError(true);
                setLoading(false);
            });
    }, []);

    if (loading) {
        return (
            <div className="weather-widget">
                <div className="weather-title">📍 Porto</div>
                <p style={{ color: 'var(--ios-text-secondary)', fontSize: '0.9rem' }}>A carregar previsão...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="weather-widget">
                <div className="weather-title">📍 Porto</div>
                <p style={{ color: 'var(--ios-text-secondary)', fontSize: '0.9rem' }}>Sem ligação à internet</p>
            </div>
        );
    }

    return (
        <div className="weather-widget">
            <div className="weather-title">📍 Tempo no Porto</div>
            <div className="weather-days">
                {forecast.map(day => {
                    const d = new Date(day.date + 'T00:00:00');
                    const isToday = d.toDateString() === new Date().toDateString();
                    return (
                        <div key={day.date} className={`weather-day ${isToday ? 'today' : ''}`}>
                            <span className="wd-label">{isToday ? 'Hoje' : WEEKDAYS_PT[d.getDay()]}</span>
                            <span className="wd-icon">{getWeatherIcon(day.weatherCode)}</span>
                            <span className="wd-temps">
                                <span className="wd-max">{day.tempMax}°</span>
                                <span className="wd-min">{day.tempMin}°</span>
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
