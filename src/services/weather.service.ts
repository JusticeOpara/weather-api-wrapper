import axios, { AxiosError } from "axios";
import { config } from "../config";
import { cacheService } from "./cache.service";
import type {
  VCApiResponse,
  CurrentWeather,
  WeatherForecastResponse,
  DailyForecast,
  WeatherQueryParams,
  ForecastQueryParams,
} from "../types/weather";

// ── Cache key helpers ─────────────────────────────────────────────────────────

const cacheKey = {
  current: (location: string, units: string) =>
    `weather:current:${location.toLowerCase()}:${units}`,
  forecast: (location: string, days: number, units: string) =>
    `weather:forecast:${location.toLowerCase()}:${days}d:${units}`,
};

// ── Unit label mapping ────────────────────────────────────────────────────────

const unitParam = (units: string): string => {
  // Visual Crossing uses: metric | us | uk
  const map: Record<string, string> = { metric: "metric", us: "us", uk: "uk" };
  return map[units] ?? "metric";
};

// ── Response normalisers ──────────────────────────────────────────────────────

const normaliseCurrentWeather = (
  data: VCApiResponse,
  location: string
): CurrentWeather => ({
  location,
  resolvedAddress: data.resolvedAddress,
  timezone: data.timezone,
  coordinates: { lat: data.latitude, lon: data.longitude },
  datetime: data.currentConditions.datetime,
  temp: data.currentConditions.temp,
  feelsLike: data.currentConditions.feelslike,
  humidity: data.currentConditions.humidity,
  windSpeed: data.currentConditions.windspeed,
  windDirection: data.currentConditions.winddir,
  conditions: data.currentConditions.conditions,
  icon: data.currentConditions.icon,
  uvIndex: data.currentConditions.uvindex,
  visibility: data.currentConditions.visibility,
  pressure: data.currentConditions.pressure,
});

const normaliseDay = (day: VCApiResponse["days"][0]): DailyForecast => ({
  date: day.datetime,
  tempMax: day.tempmax,
  tempMin: day.tempmin,
  temp: day.temp,
  feelsLikeMax: day.feelslikemax,
  feelsLikeMin: day.feelslikemin,
  humidity: day.humidity,
  windSpeed: day.windspeed,
  conditions: day.conditions,
  description: day.description,
  icon: day.icon,
  precipitationProbability: day.precipprob,
  uvIndex: day.uvindex,
  sunrise: day.sunrise,
  sunset: day.sunset,
});

const normaliseForecast = (
  data: VCApiResponse,
  location: string,
  days: number
): WeatherForecastResponse => ({
  location,
  resolvedAddress: data.resolvedAddress,
  timezone: data.timezone,
  coordinates: { lat: data.latitude, lon: data.longitude },
  description: data.description,
  days: data.days.slice(0, days).map(normaliseDay),
});

// ── Visual Crossing API caller ────────────────────────────────────────────────

const fetchFromVC = async (
  location: string,
  dateRange: string, // e.g. "today" or "next7days"
  units: string
): Promise<VCApiResponse> => {
  const url = `${config.weather.baseUrl}/${encodeURIComponent(location)}/${dateRange}`;

  try {
    const { data } = await axios.get<VCApiResponse>(url, {
      params: {
        key: config.weather.apiKey,
        unitGroup: unitParam(units),
        include: "current,days",
        contentType: "json",
      },
      timeout: 10_000,
    });
    return data;
  } catch (err) {
    const axiosErr = err as AxiosError;

    if (axiosErr.response?.status === 400) {
      throw new WeatherServiceError(
        `Location "${location}" not found. Please use a city name, zip code, or lat,lon.`,
        "LOCATION_NOT_FOUND"
      );
    }

    if (axiosErr.response?.status === 401) {
      throw new WeatherServiceError(
        "Invalid or missing API key.",
        "AUTH_ERROR"
      );
    }

    if (axiosErr.code === "ECONNABORTED") {
      throw new WeatherServiceError(
        "Weather API request timed out. Please try again.",
        "TIMEOUT"
      );
    }

    throw new WeatherServiceError(
      "Failed to fetch weather data from upstream service.",
      "UPSTREAM_ERROR"
    );
  }
};

// ── Public service methods ────────────────────────────────────────────────────

export const getCurrentWeather = async (
  location: string,
  { units = "metric" }: WeatherQueryParams = {}
): Promise<{ data: CurrentWeather; cached: boolean }> => {
  const key = cacheKey.current(location, units);

  // 1. Try cache first
  const cached = await cacheService.get<CurrentWeather>(key);
  if (cached) {
    return { data: cached, cached: true };
  }

  // 2. Fetch from Visual Crossing (today only = current conditions)
  const raw = await fetchFromVC(location, "today", units);
  const result = normaliseCurrentWeather(raw, location);

  // 3. Store in cache (current weather expires after 1 hour — shorter TTL)
  await cacheService.set(key, result, 3600);

  return { data: result, cached: false };
};

export const getWeatherForecast = async (
  location: string,
  { units = "metric", days = 7 }: ForecastQueryParams = {}
): Promise<{ data: WeatherForecastResponse; cached: boolean }> => {
  const clampedDays = Math.min(Math.max(days, 1), 15);
  const key = cacheKey.forecast(location, clampedDays, units);

  // 1. Try cache first
  const cached = await cacheService.get<WeatherForecastResponse>(key);
  if (cached) {
    return { data: cached, cached: true };
  }

  // 2. Fetch from Visual Crossing
  const raw = await fetchFromVC(location, "next15days", units);
  const result = normaliseForecast(raw, location, clampedDays);

  // 3. Store in cache with configured TTL (default 12 hours)
  await cacheService.set(key, result);

  return { data: result, cached: false };
};

// ── Custom error class ────────────────────────────────────────────────────────

export class WeatherServiceError extends Error {
  constructor(
    message: string,
    public readonly code: string
  ) {
    super(message);
    this.name = "WeatherServiceError";
  }
}
