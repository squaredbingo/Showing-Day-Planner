import { describe, expect, it, vi } from "vitest";
import { getCityById } from "@/lib/cities";
import type { OpenMeteoForecast } from "@/lib/types";
import {
  buildOpenMeteoUrl,
  getCityForecastWithCache,
  WEATHER_CACHE_MAX_STALE_MS,
  WEATHER_CACHE_TTL_MS,
  type WeatherCacheRow,
  type WeatherCacheStore,
} from "@/lib/weatherCache";

function makeValidPayload(temp = 16): OpenMeteoForecast {
  const date = "2026-11-30";
  const time: string[] = [];
  const zeros: number[] = [];
  const temps: number[] = [];

  for (let h = 0; h < 24; h++) {
    time.push(`${date}T${String(h).padStart(2, "0")}:00`);
    zeros.push(0);
    temps.push(temp);
  }

  return {
    hourly: {
      time,
      temperature_2m: temps,
      apparent_temperature: temps,
      precipitation_probability: zeros,
      rain: zeros,
      showers: zeros,
      snowfall: zeros,
      snow_depth: zeros,
      weather_code: zeros,
      wind_speed_10m: zeros,
      wind_gusts_10m: zeros,
      visibility: time.map(() => 15000),
      cloud_cover: zeros,
    },
    daily: {
      time: [date],
      sunrise: [`${date}T07:30`],
      sunset: [`${date}T16:45`],
    },
  };
}

describe("Weather cache & Open-Meteo fallback", () => {
  const toronto = getCityById("toronto");
  const baseNow = Date.parse("2026-11-30T15:00:00.000Z");

  it("builds the expected Open-Meteo URL with America/Toronto and 7 forecast days", () => {
    const url = new URL(buildOpenMeteoUrl(toronto));
    expect(url.searchParams.get("timezone")).toBe("America/Toronto");
    expect(url.searchParams.get("forecast_days")).toBe("7");
    expect(url.searchParams.get("hourly")).toContain("wind_gusts_10m");
    expect(url.searchParams.get("daily")).toBe("sunrise,sunset");
  });

  it("serves fresh cache within 1 hour without calling Open-Meteo", async () => {
    const cachedTime = new Date(baseNow - 30 * 60 * 1000).toISOString();
    const store: WeatherCacheStore = {
      get: vi.fn().mockResolvedValue({
        city: "toronto",
        payload: makeValidPayload(18),
        fetchedAt: cachedTime,
      } satisfies WeatherCacheRow),
      upsert: vi.fn(),
    };
    const fetchJson = vi.fn();

    const result = await getCityForecastWithCache(toronto, {
      store,
      fetchJson,
      nowMs: () => baseNow,
    });

    expect(result.status).toBe("fresh");
    expect(result.isStale).toBe(false);
    expect(result.forecast?.hourly.temperature_2m[0]).toBe(18);
    expect(fetchJson).not.toHaveBeenCalled();
    expect(store.upsert).not.toHaveBeenCalled();
  });

  it("fetches Open-Meteo and upserts when cache is expired (>= 1 hour)", async () => {
    const expiredTime = new Date(baseNow - WEATHER_CACHE_TTL_MS).toISOString();
    const store: WeatherCacheStore = {
      get: vi.fn().mockResolvedValue({
        city: "toronto",
        payload: makeValidPayload(12),
        fetchedAt: expiredTime,
      }),
      upsert: vi.fn().mockResolvedValue(undefined),
    };
    const fetchJson = vi.fn().mockResolvedValue(makeValidPayload(21));

    const result = await getCityForecastWithCache(toronto, {
      store,
      fetchJson,
      nowMs: () => baseNow,
    });

    expect(result.status).toBe("fresh");
    expect(result.forecast?.hourly.temperature_2m[0]).toBe(21);
    expect(fetchJson).toHaveBeenCalledTimes(1);
    expect(store.upsert).toHaveBeenCalledWith(
      "toronto",
      expect.any(Object),
      new Date(baseNow).toISOString()
    );
  });

  it("keeps and serves stale cache (<= 12 hours) when Open-Meteo fails or returns bad data", async () => {
    const staleTime = new Date(baseNow - 4 * 60 * 60 * 1000).toISOString();
    const store: WeatherCacheStore = {
      get: vi.fn().mockResolvedValue({
        city: "toronto",
        payload: makeValidPayload(15),
        fetchedAt: staleTime,
      }),
      upsert: vi.fn(),
    };

    const badPayloadFetch = vi.fn().mockResolvedValue({ invalid: true });
    const badResult = await getCityForecastWithCache(toronto, {
      store,
      fetchJson: badPayloadFetch,
      nowMs: () => baseNow,
    });

    expect(badResult.status).toBe("stale");
    expect(badResult.isStale).toBe(true);
    expect(badResult.fetchedAt).toBe(staleTime);
    expect(badResult.forecast?.hourly.temperature_2m[0]).toBe(15);
    expect(store.upsert).not.toHaveBeenCalled();
  });

  it("returns an error when cache is older than 12 hours and Open-Meteo fails", async () => {
    const tooOldTime = new Date(
      baseNow - WEATHER_CACHE_MAX_STALE_MS - 60 * 1000
    ).toISOString();
    const store: WeatherCacheStore = {
      get: vi.fn().mockResolvedValue({
        city: "toronto",
        payload: makeValidPayload(15),
        fetchedAt: tooOldTime,
      }),
      upsert: vi.fn(),
    };
    const fetchJson = vi.fn().mockRejectedValue(new Error("Network timeout"));

    const result = await getCityForecastWithCache(toronto, {
      store,
      fetchJson,
      nowMs: () => baseNow,
    });

    expect(result.status).toBe("error");
    expect(result.forecast).toBeNull();
  });

  it("falls back directly to Open-Meteo when Supabase read and write fail", async () => {
    const store: WeatherCacheStore = {
      get: vi.fn().mockRejectedValue(new Error("Supabase connection refused")),
      upsert: vi.fn().mockRejectedValue(new Error("Supabase write failed")),
    };
    const fetchJson = vi.fn().mockResolvedValue(makeValidPayload(19));

    const result = await getCityForecastWithCache(toronto, {
      store,
      fetchJson,
      nowMs: () => baseNow,
    });

    expect(result.status).toBe("fresh");
    expect(result.forecast?.hourly.temperature_2m[0]).toBe(19);
  });

  it("aborts Open-Meteo fetch after timeout and falls back to stale cache", async () => {
    const staleTime = new Date(baseNow - 2 * 60 * 60 * 1000).toISOString();
    const store: WeatherCacheStore = {
      get: vi.fn().mockResolvedValue({
        city: "toronto",
        payload: makeValidPayload(14),
        fetchedAt: staleTime,
      }),
      upsert: vi.fn(),
    };
    const slowFetch = vi.fn(
      (_url: string, signal: AbortSignal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => {
            reject(new Error("Aborted"));
          });
        })
    );

    const result = await getCityForecastWithCache(toronto, {
      store,
      fetchJson: slowFetch,
      nowMs: () => baseNow,
      timeoutMs: 25,
    });

    expect(result.status).toBe("stale");
    expect(result.forecast?.hourly.temperature_2m[0]).toBe(14);
  });
});
