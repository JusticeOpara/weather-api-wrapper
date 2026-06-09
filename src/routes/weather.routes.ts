import { Router } from "express";
import {
  getCurrentWeatherHandler,
  getWeatherForecastHandler,
  weatherErrorHandler,
} from "../controllers/weather.controller";
import {
  validateLocation,
  validateUnits,
} from "../middleware/validation.middleware";

const router = Router();

/**
 * @route   GET /weather/current/:location
 * @desc    Get current weather conditions for a location
 * @query   units  "metric" | "us" | "uk"  (default: "metric")
 * @example GET /weather/current/Lagos?units=metric
 */
router.get(
  "/current/:location",
  validateLocation,
  validateUnits,
  getCurrentWeatherHandler
);

/**
 * @route   GET /weather/forecast/:location
 * @desc    Get daily weather forecast for a location
 * @query   units  "metric" | "us" | "uk"  (default: "metric")
 * @query   days   1–15                    (default: 7)
 * @example GET /weather/forecast/Owerri?days=5&units=metric
 */
router.get(
  "/forecast/:location",
  validateLocation,
  validateUnits,
  getWeatherForecastHandler
);

// Route-scoped error handler
router.use(weatherErrorHandler);

export default router;
