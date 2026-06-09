// ── Visual Crossing API shapes ───────────────────────────────────────────────

export interface VCHourly {
  datetime: string;
  temp: number;
  feelslike: number;
  humidity: number;
  windspeed: number;
  winddir: number;
  conditions: string;
  icon: string;
  precipprob: number;
  uvindex: number;
}

export interface VCDay {
  datetime: string;
  tempmax: number;
  tempmin: number;
  temp: number;
  feelslikemax: number;
  feelslikemin: number;
  feelslike: number;
  humidity: number;
  windspeed: number;
  winddir: number;
  conditions: string;
  description: string;
  icon: string;
  precipprob: number;
  uvindex: number;
  sunrise: string;
  sunset: string;
  hours?: VCHourly[];
}

export interface VCCurrentConditions {
  datetime: string;
  temp: number;
  feelslike: number;
  humidity: number;
  windspeed: number;
  winddir: number;
  conditions: string;
  icon: string;
  uvindex: number;
  visibility: number;
  pressure: number;
}

export interface VCApiResponse {
  resolvedAddress: string;
  address: string;
  timezone: string;
  latitude: number;
  longitude: number;
  description: string;
  currentConditions: VCCurrentConditions;
  days: VCDay[];
}

// ── Our normalised API response shapes ───────────────────────────────────────

export interface CurrentWeather {
  location: string;
  resolvedAddress: string;
  timezone: string;
  coordinates: { lat: number; lon: number };
  datetime: string;
  temp: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  windDirection: number;
  conditions: string;
  icon: string;
  uvIndex: number;
  visibility: number;
  pressure: number;
}

export interface DailyForecast {
  date: string;
  tempMax: number;
  tempMin: number;
  temp: number;
  feelsLikeMax: number;
  feelsLikeMin: number;
  humidity: number;
  windSpeed: number;
  conditions: string;
  description: string;
  icon: string;
  precipitationProbability: number;
  uvIndex: number;
  sunrise: string;
  sunset: string;
}

export interface WeatherForecastResponse {
  location: string;
  resolvedAddress: string;
  timezone: string;
  coordinates: { lat: number; lon: number };
  description: string;
  days: DailyForecast[];
}

// ── Shared API response wrapper ───────────────────────────────────────────────

export interface ApiResponse<T> {
  success: true;
  cached: boolean;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    message: string;
    code: string;
  };
}

// ── Query params ──────────────────────────────────────────────────────────────

export interface WeatherQueryParams {
  units?: "metric" | "us" | "uk";
}

export interface ForecastQueryParams extends WeatherQueryParams {
  days?: number;
}
