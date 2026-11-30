import { TORONTO_TIMEZONE } from "./time";
import type { City, CityId, OpenMeteoForecast } from "./types";
import { parseOpenMeteoForecast } from "./weatherValidation";

export const WEATHER_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
export const WEATHER_CACHE_MAX_STALE_MS = 12 * 60 * 60 * 1000; // 12 hours
export const OPEN_METEO_TIMEOUT_MS = 5000; // 5 seconds
export const FORECAST_DAYS = 7;

export interface WeatherCacheRow {
  city: CityId;
  payload: unknown;
  fetchedAt: string; // ISO UTC timestamp from Supabase TIMESTAMPTZ
}

export interface WeatherCacheStore {
  get(city: CityId): Promise<WeatherCacheRow | null>;
  upsert(city: CityId, payload: OpenMeteoForecast, fetchedAt: string): Promise<void>;
}

export type FetchOpenMeteoFn = (
  url: string,
  signal: AbortSignal
) => Promise<unknown>;

export type WeatherResult =
  | {
      status: "fresh";
      forecast: OpenMeteoForecast;
      fetchedAt: string;
      isStale: false;
      cacheWarning: string | null;
    }
  | {
      status: "stale";
      forecast: OpenMeteoForecast;
      fetchedAt: string;
      isStale: true;
      cacheWarning: string;
    }
  | {
      status: "error";
      forecast: null;
      fetchedAt: string | null;
      isStale: false;
      errorMessage: string;
    };

export function buildOpenMeteoUrl(city: City): string {
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    hourly: [
      "temperature_2m",
      "apparent_temperature",
      "precipitation_probability",
      "rain",
      "showers",
      "snowfall",
      "snow_depth",
      "weather_code",
      "wind_speed_10m",
      "wind_gusts_10m",
      "visibility",
      "cloud_cover",
    ].join(","),
    daily: "sunrise,sunset",
    timezone: TORONTO_TIMEZONE,
    forecast_days: String(FORECAST_DAYS),
  });

  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

export async function defaultFetchOpenMeteo(
  url: string,
  signal: AbortSignal
): Promise<unknown> {
  const response = await fetch(url, {
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error(`Open-Meteo returned HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * Loads a city's 7-day weather forecast using Supabase as a 1-hour cache,
 * falling back to stale data up to 12 hours on upstream failure, or querying
 * Open-Meteo directly if Supabase is unavailable.
 */
export async function getCityForecastWithCache(
  city: City,
  deps: {
    store: WeatherCacheStore | null;
    fetchJson?: FetchOpenMeteoFn;
    nowMs?: () => number;
    timeoutMs?: number;
  }
): Promise<WeatherResult> {
  const fetchJson = deps.fetchJson ?? defaultFetchOpenMeteo;
  const nowMs = (deps.nowMs ?? Date.now)();
  const timeoutMs = deps.timeoutMs ?? OPEN_METEO_TIMEOUT_MS;

  // 1. Read cache from Supabase (best effort; if Supabase fails, continue to Open-Meteo)
  let validCached: { forecast: OpenMeteoForecast; fetchedAt: string; ageMs: number } | null =
    null;

  if (deps.store) {
    try {
      const row = await deps.store.get(city.id);
      if (row) {
        const fetchedAtMs = Date.parse(row.fetchedAt);
        const parsedPayload = parseOpenMeteoForecast(row.payload);
        if (!Number.isNaN(fetchedAtMs) && parsedPayload) {
          const ageMs = nowMs - fetchedAtMs;
          validCached = {
            forecast: parsedPayload,
            fetchedAt: row.fetchedAt,
            ageMs,
          };
        }
      }
    } catch {
      // Supabase is down or unreachable; proceed to Open-Meteo directly.
    }
  }

  // 2. Serve fresh cache when within 1-hour TTL
  if (validCached && validCached.ageMs < WEATHER_CACHE_TTL_MS) {
    return {
      status: "fresh",
      forecast: validCached.forecast,
      fetchedAt: validCached.fetchedAt,
      isStale: false,
      cacheWarning: null,
    };
  }

  // 3. Cache miss or expired: fetch Open-Meteo with a 5-second timeout
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = buildOpenMeteoUrl(city);
    const rawJson = await fetchJson(url, controller.signal);
    const parsed = parseOpenMeteoForecast(rawJson);

    if (!parsed) {
      throw new Error("Open-Meteo response failed schema validation");
    }

    const fetchedAt = new Date(nowMs).toISOString();

    // Upsert into Supabase (best effort so Supabase outages don't break live forecasts)
    if (deps.store) {
      try {
        await deps.store.upsert(city.id, parsed, fetchedAt);
      } catch {
        // Ignore cache write errors and still serve the fresh forecast
      }
    }

    return {
      status: "fresh",
      forecast: parsed,
      fetchedAt,
      isStale: false,
      cacheWarning: null,
    };
  } catch {
    // 4. Upstream failed or returned bad data: serve stale cache up to 12 hours old
    if (validCached && validCached.ageMs <= WEATHER_CACHE_MAX_STALE_MS) {
      return {
        status: "stale",
        forecast: validCached.forecast,
        fetchedAt: validCached.fetchedAt,
        isStale: true,
        cacheWarning:
          "Live weather update failed. Showing cached forecast.",
      };
    }

    return {
      status: "error",
      forecast: null,
      fetchedAt: validCached?.fetchedAt ?? null,
      isStale: false,
      errorMessage:
        "Could not load the latest weather forecast right now. Please try again.",
    };
  } finally {
    clearTimeout(timeoutHandle);
  }
}
