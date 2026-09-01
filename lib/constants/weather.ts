/**
 * OLHO Gestão Rural — WMO Weather Codes & Agro-Climatic Advisory Constants
 */

export interface WmoCodeInfo {
  code: number;
  description: string;
  iconName: string;
  isRain: boolean;
}

export const WMO_WEATHER_CODES: Record<number, WmoCodeInfo> = {
  0: { code: 0, description: 'Céu limpo', iconName: 'Sun', isRain: false },
  1: { code: 1, description: 'Predominantemente limpo', iconName: 'SunMedium', isRain: false },
  2: { code: 2, description: 'Parcialmente nublado', iconName: 'CloudSun', isRain: false },
  3: { code: 3, description: 'Nublado', iconName: 'Cloud', isRain: false },
  45: { code: 45, description: 'Nevoeiro', iconName: 'CloudFog', isRain: false },
  48: { code: 48, description: 'Nevoeiro com geada', iconName: 'CloudFog', isRain: false },
  51: { code: 51, description: 'Garoa leve', iconName: 'CloudDrizzle', isRain: true },
  53: { code: 53, description: 'Garoa moderada', iconName: 'CloudDrizzle', isRain: true },
  55: { code: 55, description: 'Garoa densa', iconName: 'CloudDrizzle', isRain: true },
  61: { code: 61, description: 'Chuva fraca', iconName: 'CloudRain', isRain: true },
  63: { code: 63, description: 'Chuva moderada', iconName: 'CloudRain', isRain: true },
  65: { code: 65, description: 'Chuva forte', iconName: 'CloudRain', isRain: true },
  80: { code: 80, description: 'Pancadas de chuva fracas', iconName: 'CloudRain', isRain: true },
  81: { code: 81, description: 'Pancadas de chuva moderadas', iconName: 'CloudRain', isRain: true },
  82: { code: 82, description: 'Pancadas de chuva violentas', iconName: 'CloudLightning', isRain: true },
  95: { code: 95, description: 'Tempestade com trovoadas', iconName: 'CloudLightning', isRain: true },
  96: { code: 96, description: 'Tempestade com granizo leve', iconName: 'CloudHail', isRain: true },
  99: { code: 99, description: 'Tempestade com granizo forte', iconName: 'CloudHail', isRain: true },
};

/**
 * Ideal spraying thresholds according to Brazilian Agricultural Research (Embrapa):
 * - Temperature: 15°C to 30°C (ideal: < 28°C)
 * - Relative Humidity: > 50% (ideal: > 55%)
 * - Wind Speed: 3 km/h to 10 km/h (ideal: 3 - 8 km/h; calm < 3 leads to inversion, > 10 leads to drift)
 * - Delta T: 2°C to 8°C (ideal: 2 - 6°C)
 */
export const SPRAYING_THRESHOLDS = {
  TEMP_MIN: 15,
  TEMP_MAX: 30,
  HUMIDITY_MIN: 50,
  WIND_MIN_KMH: 3,
  WIND_MAX_KMH: 10,
  DELTA_T_MIN: 2,
  DELTA_T_MAX: 8,
  DELTA_T_IDEAL_MAX: 6,
};
