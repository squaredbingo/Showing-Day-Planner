import { describe, expect, it } from "vitest";
import {
  getLabelForScore,
  pickBestSlot,
  rankAvailableSlots,
  scoreSlot,
} from "@/lib/scoring";
import type { OpenMeteoForecast } from "@/lib/types";

interface HourOverrides {
  temperature_2m?: number | null;
  apparent_temperature?: number | null;
  precipitation_probability?: number | null;
  rain?: number | null;
  showers?: number | null;
  snowfall?: number | null;
  snow_depth?: number | null;
  weather_code?: number | null;
  wind_speed_10m?: number | null;
  wind_gusts_10m?: number | null;
  visibility?: number | null;
  cloud_cover?: number | null;
}

function makeForecast(
  overridesByHour: Record<string, HourOverrides> = {},
  sunset = "2026-06-15T20:30",
  date = "2026-06-15"
): OpenMeteoForecast {
  const time: string[] = [];
  const temperature_2m: Array<number | null> = [];
  const apparent_temperature: Array<number | null> = [];
  const precipitation_probability: Array<number | null> = [];
  const rain: Array<number | null> = [];
  const showers: Array<number | null> = [];
  const snowfall: Array<number | null> = [];
  const snow_depth: Array<number | null> = [];
  const weather_code: Array<number | null> = [];
  const wind_speed_10m: Array<number | null> = [];
  const wind_gusts_10m: Array<number | null> = [];
  const visibility: Array<number | null> = [];
  const cloud_cover: Array<number | null> = [];

  for (let h = 0; h < 24; h++) {
    const key = `${date}T${String(h).padStart(2, "0")}:00`;
    const o = overridesByHour[key] ?? {};
    time.push(key);
    temperature_2m.push("temperature_2m" in o ? o.temperature_2m! : 20);
    apparent_temperature.push(
      "apparent_temperature" in o ? o.apparent_temperature! : 20
    );
    precipitation_probability.push(
      "precipitation_probability" in o ? o.precipitation_probability! : 10
    );
    rain.push("rain" in o ? o.rain! : 0);
    showers.push("showers" in o ? o.showers! : 0);
    snowfall.push("snowfall" in o ? o.snowfall! : 0);
    snow_depth.push("snow_depth" in o ? o.snow_depth! : 0);
    weather_code.push("weather_code" in o ? o.weather_code! : 1);
    wind_speed_10m.push("wind_speed_10m" in o ? o.wind_speed_10m! : 10);
    wind_gusts_10m.push("wind_gusts_10m" in o ? o.wind_gusts_10m! : 15);
    visibility.push("visibility" in o ? o.visibility! : 20000);
    cloud_cover.push("cloud_cover" in o ? o.cloud_cover! : 20);
  }

  return {
    hourly: {
      time,
      temperature_2m,
      apparent_temperature,
      precipitation_probability,
      rain,
      showers,
      snowfall,
      snow_depth,
      weather_code,
      wind_speed_10m,
      wind_gusts_10m,
      visibility,
      cloud_cover,
    },
    daily: {
      time: [date],
      sunrise: [`${date}T05:35`],
      sunset: [sunset],
    },
  };
}

describe("Weather scoring engine", () => {
  it("scores ideal showing weather at 100 (Great) with a plain-English reason", () => {
    const forecast = makeForecast();
    const result = scoreSlot(forecast, "2026-06-15", 10);
    expect(result.status).toBe("available");
    if (result.status === "available") {
      expect(result.score).toBe(100);
      expect(result.label).toBe("Great");
      expect(result.reason).toBe("Dry and 20°C, light wind");
    }
  });

  it("uses 11:00 and 12:00 (not 10:00) for preceding-hour slot fields", () => {
    // Rain/gusts at 10:00 describe 09:00-10:00 (before slot): should trigger muddy floor (10 pts),
    // NOT the in-slot rain (>2mm = 30 pts), rain prob (30 pts), or gust penalty!
    const forecast = makeForecast({
      "2026-06-15T10:00": {
        precipitation_probability: 100,
        rain: 5,
        snowfall: 2,
        wind_gusts_10m: 70,
      },
    });
    const result = scoreSlot(forecast, "2026-06-15", 10);
    expect(result.status).toBe("available");
    if (result.status === "available") {
      expect(result.score).toBe(90);
      expect(result.metrics.totalRainMm).toBe(0);
      expect(result.metrics.priorRainMm).toBe(5);
    }
  });

  it("uses 10:00, 11:00, and 12:00 for instant fields like apparent_temperature", () => {
    const forecast = makeForecast({
      "2026-06-15T10:00": { apparent_temperature: 6 },
      "2026-06-15T11:00": { apparent_temperature: 12 },
      "2026-06-15T12:00": { apparent_temperature: 12 },
    });
    const result = scoreSlot(forecast, "2026-06-15", 10);
    expect(result.status).toBe("available");
    if (result.status === "available") {
      expect(result.score).toBe(97);
    }
  });

  it("applies rain probability boundaries (20% = 0, 60% = 15, 100% = 30)", () => {
    const p20 = scoreSlot(
      makeForecast({ "2026-06-15T11:00": { precipitation_probability: 20 } }),
      "2026-06-15",
      10
    );
    const p60 = scoreSlot(
      makeForecast({ "2026-06-15T11:00": { precipitation_probability: 60 } }),
      "2026-06-15",
      10
    );
    const p100 = scoreSlot(
      makeForecast({ "2026-06-15T12:00": { precipitation_probability: 100 } }),
      "2026-06-15",
      10
    );
    expect(p20.score).toBe(100);
    expect(p60.score).toBe(85);
    expect(p100.score).toBe(70);
  });

  it("applies liquid rain (rain + showers) thresholds (>0.2mm: 15, >2mm: 30)", () => {
    const exact02 = scoreSlot(
      makeForecast({ "2026-06-15T11:00": { rain: 0.2 } }),
      "2026-06-15",
      10
    );
    const over02 = scoreSlot(
      makeForecast({ "2026-06-15T11:00": { rain: 0.2, showers: 0.1 } }),
      "2026-06-15",
      10
    );
    const exact20 = scoreSlot(
      makeForecast({ "2026-06-15T12:00": { rain: 2.0 } }),
      "2026-06-15",
      10
    );
    const over20 = scoreSlot(
      makeForecast({
        "2026-06-15T11:00": { rain: 1.5 },
        "2026-06-15T12:00": { showers: 0.6 },
      }),
      "2026-06-15",
      10
    );
    expect(exact02.score).toBe(100);
    expect(over02.score).toBe(85);
    expect(exact20.score).toBe(85);
    expect(over20.score).toBe(70);
  });

  it("applies snowfall thresholds (any: 20, >1cm: 40)", () => {
    const lightSnow = scoreSlot(
      makeForecast({ "2026-06-15T11:00": { snowfall: 0.5 } }),
      "2026-06-15",
      10
    );
    const exact1cm = scoreSlot(
      makeForecast({ "2026-06-15T11:00": { snowfall: 1.0 } }),
      "2026-06-15",
      10
    );
    const heavySnow = scoreSlot(
      makeForecast({ "2026-06-15T12:00": { snowfall: 1.2 } }),
      "2026-06-15",
      10
    );
    expect(lightSnow.score).toBe(80);
    expect(exact1cm.score).toBe(80);
    expect(heavySnow.score).toBe(60);
  });

  it("applies cold (<12°C) and heat (>24°C) penalties with max caps", () => {
    const freezing = scoreSlot(
      makeForecast({
        "2026-06-15T10:00": { apparent_temperature: -20 },
        "2026-06-15T11:00": { apparent_temperature: -20 },
        "2026-06-15T12:00": { apparent_temperature: -20 },
      }),
      "2026-06-15",
      10
    );
    const hot = scoreSlot(
      makeForecast({
        "2026-06-15T10:00": { apparent_temperature: 29 },
        "2026-06-15T11:00": { apparent_temperature: 29 },
        "2026-06-15T12:00": { apparent_temperature: 29 },
      }),
      "2026-06-15",
      10
    );
    const extremeHeat = scoreSlot(
      makeForecast({
        "2026-06-15T10:00": { apparent_temperature: 45 },
        "2026-06-15T11:00": { apparent_temperature: 45 },
        "2026-06-15T12:00": { apparent_temperature: 45 },
      }),
      "2026-06-15",
      10
    );
    expect(freezing.score).toBe(65);
    expect(hot.score).toBe(90);
    expect(extremeHeat.score).toBe(70);
  });

  it("applies wind gust penalties (>30 km/h: 0.5/km/h, max 20)", () => {
    const at30 = scoreSlot(
      makeForecast({ "2026-06-15T11:00": { wind_gusts_10m: 30 } }),
      "2026-06-15",
      10
    );
    const at50 = scoreSlot(
      makeForecast({ "2026-06-15T11:00": { wind_gusts_10m: 50 } }),
      "2026-06-15",
      10
    );
    const at90 = scoreSlot(
      makeForecast({ "2026-06-15T12:00": { wind_gusts_10m: 90 } }),
      "2026-06-15",
      10
    );
    expect(at30.score).toBe(100);
    expect(at50.score).toBe(90);
    expect(at90.score).toBe(80);
  });

  it("applies proportional post-sunset penalty (up to 30 points)", () => {
    const halfDark = scoreSlot(
      makeForecast({}, "2026-06-15T17:00"),
      "2026-06-15",
      16
    );
    const allDark = scoreSlot(
      makeForecast({}, "2026-06-15T16:00"),
      "2026-06-15",
      16
    );
    expect(halfDark.score).toBe(85);
    expect(allDark.score).toBe(70);
  });

  it("applies fog (10), muddy floors (10 once), and heavy cloud (5)", () => {
    const fog = scoreSlot(
      makeForecast({ "2026-06-15T11:00": { weather_code: 45 } }),
      "2026-06-15",
      10
    );
    const muddyBoth = scoreSlot(
      makeForecast({
        "2026-06-15T08:00": { rain: 1.0 },
        "2026-06-15T10:00": { snow_depth: 0.05 },
      }),
      "2026-06-15",
      10
    );
    const overcast = scoreSlot(
      makeForecast({
        "2026-06-15T10:00": { cloud_cover: 80 },
        "2026-06-15T11:00": { cloud_cover: 90 },
        "2026-06-15T12:00": { cloud_cover: 85 },
      }),
      "2026-06-15",
      10
    );
    expect(fog.score).toBe(90);
    expect(muddyBoth.score).toBe(90);
    expect(overcast.score).toBe(95);
  });

  it("enforces hard caps for freezing rain (max 10) and thunderstorms (max 15)", () => {
    const freezingRain = scoreSlot(
      makeForecast({ "2026-06-15T11:00": { weather_code: 66 } }),
      "2026-06-15",
      10
    );
    const thunderstorm = scoreSlot(
      makeForecast({ "2026-06-15T12:00": { weather_code: 95 } }),
      "2026-06-15",
      10
    );
    expect(freezingRain.score).toBe(10);
    expect(thunderstorm.score).toBe(15);
    expect(freezingRain.status === "available" && freezingRain.label).toBe(
      "Poor"
    );
  });

  it("marks a slot unavailable when any required value is null or missing", () => {
    const missingTemp = makeForecast({
      "2026-06-15T11:00": { temperature_2m: null },
    });
    const missingPriorRain = makeForecast({
      "2026-06-15T08:00": { rain: null },
    });
    expect(scoreSlot(missingTemp, "2026-06-15", 10).status).toBe("unavailable");
    expect(scoreSlot(missingPriorRain, "2026-06-15", 10).status).toBe(
      "unavailable"
    );
  });

  it("assigns correct label boundaries", () => {
    expect(getLabelForScore(80)).toBe("Great");
    expect(getLabelForScore(79)).toBe("Good");
    expect(getLabelForScore(65)).toBe("Good");
    expect(getLabelForScore(64)).toBe("Fair");
    expect(getLabelForScore(45)).toBe("Fair");
    expect(getLabelForScore(44)).toBe("Poor");
  });

  it("ranks slots by score descending and breaks ties by earlier date and hour", () => {
    const f1 = makeForecast({}, "2026-06-15T20:30", "2026-06-15");
    const f2 = makeForecast({}, "2026-06-16T20:30", "2026-06-16");
    const s1 = scoreSlot(f1, "2026-06-15", 12);
    const s2 = scoreSlot(f1, "2026-06-15", 10);
    const s3 = scoreSlot(f2, "2026-06-16", 10);
    const ranked = rankAvailableSlots([s3, s1, s2]);
    expect(ranked.map((s) => `${s.date}:${s.startHour}`)).toEqual([
      "2026-06-15:10",
      "2026-06-15:12",
      "2026-06-16:10",
    ]);
    expect(pickBestSlot([s3, s1, s2])?.startHour).toBe(10);
  });
});
