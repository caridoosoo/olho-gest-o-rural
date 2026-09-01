/**
 * OLHO Gestão Rural — Agrometeorology, Delta T & Spraying Advisory Domain Service
 * Open-Meteo telemetry consumer with psychrometrics and Embrapa agronomic spraying thresholds.
 */

import type {
  AgroClimaticMetrics,
  WeatherCurrent,
  DailyForecast,
  SprayingAdvisory,
  SprayingRiskLevel,
} from '@/types/weather.types';
import { WMO_WEATHER_CODES } from '@/lib/constants/weather';

export class WeatherService {
  /**
   * Calculates Dew Point (Td), Wet Bulb Temperature (Tw), Delta T, and Cattle Thermal Comfort Index (THI).
   */
  calculatePsychrometrics(temperatureC: number, relativeHumidity: number) {
    const T = temperatureC;
    const RH = Math.max(1, Math.min(100, relativeHumidity));

    // Magnus-Tetens formula for Dew Point
    const a = 17.27;
    const b = 237.7;
    const alpha = (a * T) / (b + T) + Math.log(RH / 100);
    const dewPointC = (b * alpha) / (a - alpha);

    // Stull (2011) formula for Wet Bulb Temperature (°C)
    const Tw =
      T * Math.atan(0.151977 * Math.pow(RH + 8.313659, 0.5)) +
      Math.atan(T + RH) -
      Math.atan(RH - 1.676331) +
      0.00391838 * Math.pow(RH, 1.5) * Math.atan(0.023101 * RH) -
      4.686035;

    // Delta T = Dry Bulb - Wet Bulb
    const deltaT = Math.max(0, T - Tw);

    // THI (Temperature Humidity Index for Bovine Livestock Stress)
    const thi = 0.8 * T + (RH / 100) * (T - 14.4) + 46.4;

    return {
      dewPointC: Number(dewPointC.toFixed(1)),
      wetBulbC: Number(Tw.toFixed(1)),
      deltaT: Number(deltaT.toFixed(1)),
      thermalComfortIndex: Number(thi.toFixed(1)),
    };
  }

  /**
   * Evaluates agronomic spraying feasibility against Embrapa standard guidelines.
   */
  evaluateSprayingConditions(
    tempC: number,
    humidity: number,
    windKmH: number,
    deltaT: number
  ): SprayingAdvisory {
    let deltaTStatus: SprayingAdvisory['deltaTStatus'] = 'ideal';
    let windStatus: SprayingAdvisory['windStatus'] = 'ideal';
    let tempStatus: SprayingAdvisory['tempStatus'] = 'ideal';

    // 1. Delta T Evaluation
    if (deltaT < 2.0) {
      deltaTStatus = 'low_risk_evaporation';
    } else if (deltaT <= 6.0) {
      deltaTStatus = 'ideal';
    } else if (deltaT <= 8.0) {
      deltaTStatus = 'high_evaporation_risk';
    } else {
      deltaTStatus = 'critical_drift_risk';
    }

    // 2. Wind Speed Evaluation
    if (windKmH < 3.0) {
      windStatus = 'calm';
    } else if (windKmH <= 10.0) {
      windStatus = 'ideal';
    } else if (windKmH <= 15.0) {
      windStatus = 'excessive_drift';
    } else {
      windStatus = 'dangerous';
    }

    // 3. Temperature Evaluation
    if (tempC < 15.0) {
      tempStatus = 'low';
    } else if (tempC <= 30.0) {
      tempStatus = 'ideal';
    } else {
      tempStatus = 'excessive_heat';
    }

    // Comprehensive Risk Assessment
    let riskLevel: SprayingRiskLevel = 'ideal';
    let primaryReason = 'Condições meteorológicas ideais para aplicação defensiva.';
    let recommendation = 'Janela de pulverização aberta com alta eficiência e mínimo risco de deriva.';

    if (windStatus === 'dangerous' || deltaTStatus === 'critical_drift_risk' || tempStatus === 'excessive_heat') {
      riskLevel = 'critico';
      if (windStatus === 'dangerous') {
        primaryReason = `Vento muito forte (${windKmH} km/h). Risco extremo de deriva para lavouras vizinhas ou pastos.`;
        recommendation = 'Interrompa imediatamente as operações de pulverização.';
      } else if (deltaTStatus === 'critical_drift_risk') {
        primaryReason = `Delta T crítico (${deltaT}°C). Gotas evaporam antes de atingir o alvo foliar.`;
        recommendation = 'Suspenda a calda até que a umidade suba e a temperatura caia.';
      } else {
        primaryReason = `Temperatura muito elevada (${tempC}°C). Risco de fitotoxicidade e rápida perda por evaporação.`;
        recommendation = 'Aguarde o período do fim da tarde ou início da manhã.';
      }
    } else if (windStatus === 'calm' || deltaTStatus === 'high_evaporation_risk' || windStatus === 'excessive_drift') {
      riskLevel = 'alto';
      if (windStatus === 'calm') {
        primaryReason = 'Vento em calmaria (< 3 km/h). Risco de inversão térmica com suspensão de microgotas.';
        recommendation = 'Aplique apenas com bicos antideriva e monitore a circulação de ar.';
      } else if (deltaTStatus === 'high_evaporation_risk') {
        primaryReason = `Delta T elevado (${deltaT}°C). Risco moderado a alto de evaporação da gota.`;
        recommendation = 'Utilize adjuvantes antideriva e aumente o diâmetro médio volumétrico (DMV).';
      } else {
        primaryReason = `Vento acima do recomendado (${windKmH} km/h). Risco de arrasto da calda.`;
        recommendation = 'Reduza a altura da barra e utilize pontas de indução de ar.';
      }
    } else if (tempStatus === 'low' || deltaTStatus === 'low_risk_evaporation' || humidity < 50) {
      riskLevel = 'moderado';
      primaryReason = 'Condições aceitáveis com restrições operacionais pontuais.';
      recommendation = 'Monitore a velocidade do vento a cada 30 minutos durante a aplicação.';
    }

    const canSprayNow = riskLevel === 'ideal' || riskLevel === 'moderado';

    return {
      canSprayNow,
      riskLevel,
      primaryReason,
      recommendation,
      deltaT,
      deltaTStatus,
      windStatus,
      tempStatus,
    };
  }

  /**
   * Fetches real-time weather and 7-day forecast from Open-Meteo API.
   */
  async fetchWeather(params: {
    latitude?: number | null;
    longitude?: number | null;
    city?: string | null;
    state?: string | null;
    signal?: AbortSignal;
  } = {}): Promise<AgroClimaticMetrics> {
    let lat = params.latitude != null ? Number(params.latitude) : -11.73;
    let lng = params.longitude != null ? Number(params.longitude) : -49.07;
    const city = params.city || 'Gurupi';

    // If city provided without coords, attempt geocoding
    if (params.latitude == null && params.city) {
      try {
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt&format=json`,
          { signal: params.signal }
        );
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          if (geoData.results && geoData.results.length > 0) {
            lat = geoData.results[0].latitude;
            lng = geoData.results[0].longitude;
          }
        }
      } catch {
        // Fallback to default coordinates
      }
    }

    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&timezone=America%2FSao_Paulo&forecast_days=7&language=pt`;

    const res = await fetch(forecastUrl, {
      signal: params.signal,
      next: { revalidate: 900 }, // Cache 15 min on Next.js
    });

    if (!res.ok) {
      throw new Error(`Falha ao consultar serviço meteorológico (Open-Meteo HTTP ${res.status}).`);
    }

    const data = await res.json();
    const curr = data.current;

    if (!curr) {
      throw new Error('Dados meteorológicos atuais indisponíveis para esta localidade.');
    }

    const tempC = Number(curr.temperature_2m) || 25;
    const humidity = Number(curr.relative_humidity_2m) || 60;
    const windKmH = Number(curr.wind_speed_10m) || 5;
    const psychrometrics = this.calculatePsychrometrics(tempC, humidity);

    const wmoInfo = WMO_WEATHER_CODES[curr.weather_code] || {
      code: curr.weather_code,
      description: 'Tempo variável',
      iconName: 'CloudSun',
      isRain: false,
    };

    const current: WeatherCurrent = {
      temperatureC: Math.round(tempC),
      relativeHumidity: Math.round(humidity),
      windSpeedKmH: Math.round(windKmH),
      windDirectionDegrees: Number(curr.wind_direction_10m) || 0,
      windGustsKmH: Math.round(Number(curr.wind_gusts_10m) || windKmH),
      precipitationMm: Number(curr.precipitation) || 0,
      weatherCode: curr.weather_code,
      weatherDescription: wmoInfo.description,
      isDay: Boolean(curr.is_day),
      timestamp: curr.time || new Date().toISOString(),
      deltaT: psychrometrics.deltaT,
      dewPointC: psychrometrics.dewPointC,
      thermalComfortIndex: psychrometrics.thermalComfortIndex,
    };

    const spraying = this.evaluateSprayingConditions(
      tempC,
      humidity,
      windKmH,
      psychrometrics.deltaT
    );

    const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const forecast: DailyForecast[] = [];

    if (data.daily?.time && Array.isArray(data.daily.time)) {
      for (let i = 0; i < data.daily.time.length; i++) {
        const dateStr = data.daily.time[i];
        const d = new Date(dateStr + 'T12:00:00');
        const dayCode = data.daily.weather_code?.[i] ?? 0;
        const dayWmo = WMO_WEATHER_CODES[dayCode] || { description: 'Tempo variável', iconName: 'Sun' };
        const maxT = Math.round(data.daily.temperature_2m_max?.[i] ?? 30);
        const minT = Math.round(data.daily.temperature_2m_min?.[i] ?? 20);
        const maxWind = Math.round(data.daily.wind_speed_10m_max?.[i] ?? 10);
        const precipSum = Number(data.daily.precipitation_sum?.[i] ?? 0);
        const precipProb = Number(data.daily.precipitation_probability_max?.[i] ?? 0);

        // Calculate approximate daily spraying risk
        let dailyRisk: SprayingRiskLevel = 'ideal';
        if (precipSum > 5 || maxWind > 20 || maxT > 36) {
          dailyRisk = 'critico';
        } else if (precipSum > 0 || maxWind > 12 || maxT > 32) {
          dailyRisk = 'alto';
        } else if (maxWind < 3 || maxT < 15) {
          dailyRisk = 'moderado';
        }

        forecast.push({
          date: dateStr,
          weekday: weekdays[d.getDay()],
          tempMinC: minT,
          tempMaxC: maxT,
          precipitationProbability: precipProb,
          precipitationSumMm: precipSum,
          weatherCode: dayCode,
          weatherDescription: dayWmo.description,
          maxWindSpeedKmH: maxWind,
          sprayingRisk: dailyRisk,
        });
      }
    }

    return {
      current,
      forecast,
      spraying,
      lastUpdated: new Date().toISOString(),
    };
  }
}
