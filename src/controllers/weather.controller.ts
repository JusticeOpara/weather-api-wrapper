import type { Request, Response, NextFunction } from "express";
import {
  getCurrentWeather,
  getWeatherForecast,
  WeatherServiceError,
} from "../services/weather.service";
import type {
  WeatherQueryParams,
  ForecastQueryParams,
  ApiResponse,
  ApiErrorResponse,
  CurrentWeather,
  WeatherForecastResponse,
} from "../types/weather";

// ── GET /weather/current/:location ───────────────────────────────────────────

export const getCurrentWeatherHandler = async (
  req: Request<{ location: string }, unknown, unknown, WeatherQueryParams>,
  res: Response<ApiResponse<CurrentWeather> | ApiErrorResponse>,
  next: NextFunction
): Promise<void> => {
  try {
    const { location } = req.params;
    const { units = "metric" } = req.query;

    const { data, cached } = await getCurrentWeather(location, { units });

    res.json({ success: true, cached, data });
  } catch (err) {
    next(err);
  }
};

// ── GET /weather/forecast/:location ──────────────────────────────────────────

export const getWeatherForecastHandler = async (
  req: Request<{ location: string }, unknown, unknown, ForecastQueryParams>,
  res: Response<ApiResponse<WeatherForecastResponse> | ApiErrorResponse>,
  next: NextFunction
): Promise<void> => {
  try {
    const { location } = req.params;
    const { units = "metric", days } = req.query;

    const parsedDays = days ? parseInt(String(days), 10) : 7;

    if (isNaN(parsedDays) || parsedDays < 1 || parsedDays > 15) {
      res.status(400).json({
        success: false,
        error: {
          message: "Query param 'days' must be a number between 1 and 15.",
          code: "INVALID_PARAMS",
        },
      });
      return;
    }

    const { data, cached } = await getWeatherForecast(location, {
      units,
      days: parsedDays,
    });

    res.json({ success: true, cached, data });
  } catch (err) {
    next(err);
  }
};

// ── Error handler (used in the router) ───────────────────────────────────────

export const weatherErrorHandler = (
  err: unknown,
  _req: Request,
  res: Response<ApiErrorResponse>,
  _next: NextFunction
): void => {
  if (err instanceof WeatherServiceError) {
    const statusMap: Record<string, number> = {
      LOCATION_NOT_FOUND: 404,
      AUTH_ERROR: 401,
      TIMEOUT: 504,
      UPSTREAM_ERROR: 502,
    };
    res.status(statusMap[err.code] ?? 500).json({
      success: false,
      error: { message: err.message, code: err.code },
    });
    return;
  }

  console.error("[Unhandled Error]", err);
  res.status(500).json({
    success: false,
    error: {
      message: "An unexpected error occurred.",
      code: "INTERNAL_ERROR",
    },
  });
};
