import type { Request, Response, NextFunction } from "express";
import type { ApiErrorResponse } from "../types/weather";

const VALID_UNITS = ["metric", "us", "uk"];

/**
 * Validates the :location param — rejects empty or suspiciously long values.
 */
export const validateLocation = (
  req: Request,
  res: Response<ApiErrorResponse>,
  next: NextFunction
): void => {
  const { location } = req.params;

  if (!location || String(location).trim().length === 0) {
    res.status(400).json({
      success: false,
      error: { message: "Location parameter is required.", code: "MISSING_LOCATION" },
    });
    return;
  }

  if (location.length > 100) {
    res.status(400).json({
      success: false,
      error: { message: "Location parameter is too long (max 100 characters).", code: "INVALID_PARAMS" },
    });
    return;
  }

  next();
};

/**
 * Validates the optional ?units query param.
 */
export const validateUnits = (
  req: Request,
  res: Response<ApiErrorResponse>,
  next: NextFunction
): void => {
  const { units } = req.query;

  if (units && !VALID_UNITS.includes(String(units))) {
    res.status(400).json({
      success: false,
      error: {
        message: `Invalid units "${units}". Accepted values: ${VALID_UNITS.join(", ")}.`,
        code: "INVALID_PARAMS",
      },
    });
    return;
  }

  next();
};
