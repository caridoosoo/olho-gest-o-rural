/**
 * OLHO Weather & Agro-Climatic Telemetry Service
 * Version: 2.0.0
 * Architecture: Open-Meteo Integration with AbortController & Agronomic Spraying Risk Engine
 */

import { setState } from '../core/state.js';
import { emit, EVENT_CHANNELS } from '../core/events.js';

export const WMO_ICONS = {
  0: '☀️', 1: '🌤', 2: '⛅', 3: '☁️', 45: '🌫', 48: '🌫',
  51: '🌦', 61: '🌧', 63: '🌧', 71: '❄️', 80: '🌦', 81: '🌧', 95: '⛈', 99: '⛈'
};

export const WMO_DESCRIPTIONS = {
  0: 'Céu limpo',
  1: 'Principalmente limpo',
  2: 'Parcialmente nublado',
  3: 'Nublado',
  45: 'Névoa',
  48: 'Névoa com geada',
  51: 'Garoa leve',
  61: 'Chuva moderada',
  63: 'Chuva forte',
  71: 'Neve',
  80: 'Pancadas de chuva',
  81: 'Chuva forte',
  95: 'Tempestade',
  99: 'Tempestade com granizo'
};

/**
 * Generates agronomic alerts based on telemetry metrics.
 * 
 * @param {Object} metrics
 * @param {number} metrics.windSpeed - km/h
 * @param {number} metrics.precipitation - mm
 * @param {number} metrics.temperature - °C
 * @param {number} metrics.humidity - %
 */
export function generateAgroAlerts({ windSpeed = 0, precipitation = 0, temperature = 25, humidity = 60 }) {
  const alerts = [];

  if (windSpeed > 40) {
    alerts.push({ tipo: 'aviso', txt: '💨 Ventos fortes — evitar pulverização defensiva para evitar deriva.' });
  }
  if (precipitation > 5) {
    alerts.push({ tipo: 'aviso', txt: '🌧 Chuva significativa — adiar adubações de cobertura e operações de campo.' });
  }
  if (temperature > 38) {
    alerts.push({ tipo: 'perigo', txt: '🔥 Temperatura muito alta — atenção redobrada ao estresse calórico do rebanho.' });
  }
  if (temperature < 12) {
    alerts.push({ tipo: 'info', txt: '❄️ Temperatura baixa — monitorar bezerros jovens e pastagens sensíveis.' });
  }
  if (humidity > 85) {
    alerts.push({ tipo: 'aviso', txt: '💧 Alta umidade do ar — aumento do risco de proliferação de fungos foliares.' });
  }
  if (!alerts.length) {
    alerts.push({ tipo: 'sucesso', txt: '✅ Condições climáticas favoráveis para manejo e atividades rurais.' });
  }

  return alerts;
}

/**
 * Fetches real-time weather and 7-day forecast from Open-Meteo API.
 * 
 * @param {Object} [params={}]
 * @param {string} [params.city='Gurupi']
 * @param {string} [params.state='TO']
 * @param {number} [params.latitude]
 * @param {number} [params.longitude]
 * @param {AbortSignal} [params.signal]
 */
export async function fetchWeather(params = {}) {
  const city = params.city || 'Gurupi';
  const state = params.state || 'TO';
  let lat = params.latitude != null ? params.latitude : -11.73;
  let lng = params.longitude != null ? params.longitude : -49.07;

  setState(prev => ({
    weather: { ...prev.weather, isLoading: true, error: null }
  }), 'WEATHER_FETCHING');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 9000);
  const signal = params.signal || controller.signal;

  try {
    // If exact coordinates not supplied, resolve via geocoding
    if (params.latitude == null || params.longitude == null) {
      try {
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt&format=json`,
          { signal }
        );
        if (geoRes.ok) {
          const geo = await geoRes.json();
          if (geo.results && geo.results.length) {
            lat = geo.results[0].latitude;
            lng = geo.results[0].longitude;
          }
        }
      } catch (e) {
        console.warn('[Weather Service] Geocoding fallback to default coordinates:', e.message);
      }
    }

    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=America%2FSao_Paulo&forecast_days=7&language=pt`;
    const res = await fetch(forecastUrl, { signal });
    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }

    const d = await res.json();
    const c = d.current;
    if (!c) {
      throw new Error('Dados climáticos indisponíveis no momento.');
    }

    const icon = WMO_ICONS[c.weather_code] || '🌤';
    const desc = WMO_DESCRIPTIONS[c.weather_code] || 'Tempo variável';

    const alerts = generateAgroAlerts({
      windSpeed: c.wind_speed_10m || 0,
      precipitation: c.precipitation || 0,
      temperature: c.temperature_2m || 0,
      humidity: c.relative_humidity_2m || 0
    });

    const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const previsao7Dias = [];
    if (d.daily?.time) {
      d.daily.time.forEach((t, i) => {
        const dt = new Date(t + 'T12:00:00');
        previsao7Dias.push({
          dataIso: t,
          diaSemana: days[dt.getDay()],
          icon: WMO_ICONS[d.daily.weather_code[i]] || '🌤',
          tempMax: Math.round(d.daily.temperature_2m_max[i]),
          tempMin: Math.round(d.daily.temperature_2m_min[i]),
          chuvaMm: d.daily.precipitation_sum[i]
        });
      });
    }

    const telemetry = {
      cidade: city,
      estado: state,
      lat,
      lng,
      temp: Math.round(c.temperature_2m),
      desc,
      icon,
      umidade: c.relative_humidity_2m,
      vento: Math.round(c.wind_speed_10m),
      chuva: c.precipitation,
      previsao: previsao7Dias,
      alertas
    };

    setState(prev => ({
      weather: {
        ...prev.weather,
        telemetry,
        lastFetched: Date.now(),
        isLoading: false,
        error: null
      }
    }), 'WEATHER_FETCH_SUCCESS');

    emit(EVENT_CHANNELS.WEATHER_UPDATED, { weather: telemetry });
    return telemetry;
  } catch (err) {
    clearTimeout(timeoutId);
    setState(prev => ({
      weather: {
        ...prev.weather,
        isLoading: false,
        error: err.message
      }
    }), 'WEATHER_FETCH_ERROR');
    throw err;
  }
}
