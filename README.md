# Weather API Wrapper Service

A Node.js + TypeScript REST API that wraps the Visual Crossing Weather API with Redis-backed caching.

## Features

- Current weather conditions by city name, zip code, or `lat,lon`
- Multi-day forecast (1–15 days)
- Redis caching with configurable TTL (default 12h for forecasts, 1h for current)
- Graceful Redis fallback — app works even if Redis is down
- `X-Cache: HIT | MISS` response header
- Input validation and structured error responses

## Prerequisites

- Node.js 18+
- Redis 6+ running locally (or a remote instance)
- A free Visual Crossing API key → https://www.visualcrossing.com/weather-api

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy the env template and fill in your values
cp .env.example .env
```

Edit `.env`:
```
WEATHER_API_KEY=your_api_key_here
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
```

## Running

```bash
# Development (auto-reload)
npm run dev

# Production
npm run build
npm start
```

## API Endpoints

### Health Check
```
GET /health
```

### Current Weather
```
GET /weather/current/:location?units=metric
```

**Params:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| location | path | ✅ | City name, zip code, or `lat,lon` |
| units | query | ❌ | `metric` (default) \| `us` \| `uk` |

**Example:**
```
GET /weather/current/Lagos?units=metric
GET /weather/current/Owerri
GET /weather/current/6.4550,7.5248
```

**Response:**
```json
{
  "success": true,
  "cached": false,
  "data": {
    "location": "Lagos",
    "resolvedAddress": "Lagos, Lagos, Nigeria",
    "timezone": "Africa/Lagos",
    "coordinates": { "lat": 6.4550, "lon": 3.3841 },
    "datetime": "13:00:00",
    "temp": 29.5,
    "feelsLike": 33.2,
    "humidity": 78,
    "windSpeed": 14.8,
    "windDirection": 225,
    "conditions": "Partially cloudy",
    "icon": "partly-cloudy-day",
    "uvIndex": 6,
    "visibility": 16,
    "pressure": 1010.4
  }
}
```

---

### Weather Forecast
```
GET /weather/forecast/:location?days=7&units=metric
```

**Params:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| location | path | ✅ | City name, zip code, or `lat,lon` |
| days | query | ❌ | Number of days 1–15 (default: 7) |
| units | query | ❌ | `metric` (default) \| `us` \| `uk` |

**Example:**
```
GET /weather/forecast/Abuja?days=5
GET /weather/forecast/Port+Harcourt?days=3&units=us
```

**Response:**
```json
{
  "success": true,
  "cached": true,
  "data": {
    "location": "Abuja",
    "resolvedAddress": "Abuja, Federal Capital Territory, Nigeria",
    "timezone": "Africa/Lagos",
    "coordinates": { "lat": 9.0579, "lon": 7.4951 },
    "description": "Similar temperatures continuing with a chance of rain Friday through Sunday.",
    "days": [
      {
        "date": "2024-06-09",
        "tempMax": 34.2,
        "tempMin": 22.1,
        "temp": 28.5,
        "feelsLikeMax": 38.0,
        "feelsLikeMin": 23.5,
        "humidity": 65,
        "windSpeed": 12.0,
        "conditions": "Partially cloudy",
        "description": "Partly cloudy throughout the day.",
        "icon": "partly-cloudy-day",
        "precipitationProbability": 20,
        "uvIndex": 8,
        "sunrise": "06:17:00",
        "sunset": "18:45:00"
      }
    ]
  }
}
```

## Error Responses

All errors follow this shape:
```json
{
  "success": false,
  "error": {
    "message": "Location \"xyz\" not found.",
    "code": "LOCATION_NOT_FOUND"
  }
}
```

| Code | HTTP Status | Cause |
|------|-------------|-------|
| `LOCATION_NOT_FOUND` | 404 | Location doesn't exist |
| `AUTH_ERROR` | 401 | Invalid API key |
| `TIMEOUT` | 504 | Visual Crossing timed out |
| `UPSTREAM_ERROR` | 502 | Visual Crossing returned an error |
| `INVALID_PARAMS` | 400 | Bad query param values |
| `MISSING_LOCATION` | 400 | Empty location param |
| `NOT_FOUND` | 404 | Unknown route |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

## Caching Strategy

| Endpoint | TTL | Cache Key Pattern |
|----------|-----|-------------------|
| `/weather/current/:loc` | 1 hour | `weather:current:{location}:{units}` |
| `/weather/forecast/:loc` | 12 hours | `weather:forecast:{location}:{days}d:{units}` |

Check the `X-Cache` response header to see if a response was served from cache (`HIT`) or fetched live (`MISS`).

The app **degrades gracefully** if Redis is unavailable — every request hits the Visual Crossing API directly with no errors thrown.

## Project Structure

```
src/
├── config/         # Environment variable loading
├── controllers/    # Request handlers + error handler
├── middleware/     # Logger, cache header, validation
├── routes/         # Express route definitions
├── services/
│   ├── cache.service.ts    # Redis wrapper (get/set/del/ttl)
│   └── weather.service.ts  # Visual Crossing API + cache logic
└── types/
    └── weather.ts  # All TypeScript interfaces
```
