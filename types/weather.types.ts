/**
 * OLHO Gestão Rural — Weather, Agrometeorology & Spraying Advisory Domain Types
 */

export type SprayingRiskLevel = 'ideal' | 'moderado' | 'alto' | 'critico';

export interface LocationCoordinates {
  latitude: number;
  longitude: number;
  municipality?: string | null;
  stateCode?: string | null;
}

export interface WeatherCurrent {
  temperatureC: number;
  relativeHumidity: number;
  windSpeedKmH: number;
  windDirectionDegrees: number;
  windGustsKmH: number;
  precipitationMm: number;
  weatherCode: number;
  weatherDescription: string;
  isDay: boolean;
  timestamp: string;
  // Psychrometric parameters
  deltaT: number;
  dewPointC: number;
  thermalComfortIndex: number;
}

export interface DailyForecast {
  date: string;
  weekday: string;
  tempMinC: number;
  tempMaxC: number;
  precipitationProbability: number;
  precipitationSumMm: number;
  weatherCode: number;
  weatherDescription: string;
  maxWindSpeedKmH: number;
  sprayingRisk: SprayingRiskLevel;
}

export interface SprayingAdvisory {
  canSprayNow: boolean;
  riskLevel: SprayingRiskLevel;
  primaryReason: string;
  recommendation: string;
  deltaT: number;
  deltaTStatus: 'low_risk_evaporation' | 'ideal' | 'high_evaporation_risk' | 'critical_drift_risk';
  windStatus: 'calm' | 'ideal' | 'excessive_drift' | 'dangerous';
  tempStatus: 'ideal' | 'excessive_heat' | 'low';
}

export interface AgroClimaticMetrics {
  current: WeatherCurrent;
  forecast: DailyForecast[];
  spraying: SprayingAdvisory;
  lastUpdated: string;
}
