import { SCORING_CONFIG } from "./scoringConfig";
import { getSlotByStartHour } from "./slots";
import { formatHourlyKey, parseLocalDateTime } from "./time";
import type {
  AvailableScoredSlot,
  DayForecast,
  ForecastLabel,
  OpenMeteoForecast,
  OpenMeteoHourly,
  PenaltyItem,
  ScoredSlot,
  SlotMetrics,
  SlotStartHour,
  UnavailableScoredSlot,
} from "./types";

export function getLabelForScore(score: number): ForecastLabel {
  if (score >= SCORING_CONFIG.labels.greatMin) return "Great";
  if (score >= SCORING_CONFIG.labels.goodMin) return "Good";
  if (score >= SCORING_CONFIG.labels.fairMin) return "Fair";
  return "Poor";
}

function buildUnavailableSlot(
  date: string,
  startHour: SlotStartHour
): UnavailableScoredSlot {
  const slot = getSlotByStartHour(startHour);
  return {
    status: "unavailable",
    date,
    startHour,
    slotSlug: slot.slug,
    slotLabel: slot.label,
    score: null,
    label: null,
    reason: "Forecast unavailable",
  };
}

function buildHourlyIndexMap(hourly: OpenMeteoHourly): Map<string, number> {
  const map = new Map<string, number>();
  hourly.time.forEach((timestamp, idx) => {
    map.set(timestamp, idx);
  });
  return map;
}

function readHourlyNumber(
  arr: Array<number | null> | undefined,
  index: number | undefined
): number | null {
  if (!arr || index === undefined) return null;
  const val = arr[index];
  if (typeof val !== "number" || Number.isNaN(val)) {
    return null;
  }
  return val;
}

function average(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function buildReasonText(
  penalties: PenaltyItem[],
  hardCapReason: string | null,
  metrics: SlotMetrics
): string {
  const tempRounded = Math.round(metrics.avgTempC);

  if (hardCapReason) {
    return `${hardCapReason}, ${tempRounded}°C`;
  }

  // Sort penalties descending by points so the most important factor comes first
  const sorted = [...penalties].sort((a, b) => b.points - a.points);
  const meaningful = sorted.filter((p) => p.points >= 5);

  if (meaningful.length === 0) {
    const windDesc =
      metrics.avgWindSpeedKmh <= SCORING_CONFIG.lightWindMaxKmh
        ? "light wind"
        : "breezy";
    return `Dry and ${tempRounded}°C, ${windDesc}`;
  }

  const topReasons = meaningful.slice(0, 2).map((p) => p.shortReason);
  const hasTempReason = meaningful
    .slice(0, 2)
    .some((p) => p.key === "cold" || p.key === "heat");

  if (!hasTempReason) {
    return `${topReasons.join(", ")}, ${tempRounded}°C`;
  }
  return topReasons.join(", ");
}

/**
 * Scores a single 2-hour showing slot using Open-Meteo hourly and daily arrays.
 * Returns status "unavailable" whenever any required metric is missing or null.
 */
export function scoreSlot(
  forecast: OpenMeteoForecast,
  date: string,
  startHour: SlotStartHour,
  hourlyIndexMap?: Map<string, number>
): ScoredSlot {
  const slotDef = getSlotByStartHour(startHour);
  const indexMap = hourlyIndexMap ?? buildHourlyIndexMap(forecast.hourly);

  // Daily sunset is required to calculate post-sunset darkness penalty
  const dayIndex = forecast.daily.time.indexOf(date);
  const sunsetRaw =
    dayIndex >= 0 ? forecast.daily.sunset[dayIndex] ?? null : null;
  const sunsetParsed = sunsetRaw ? parseLocalDateTime(sunsetRaw) : null;
  if (!sunsetParsed || sunsetParsed.date !== date) {
    return buildUnavailableSlot(date, startHour);
  }

  // Instant values: e.g. 10:00, 11:00, 12:00 for a 10-12 slot
  const instantHours = [startHour, startHour + 1, startHour + 2];
  // Preceding-hour values inside the slot: e.g. 11:00 and 12:00 for 10-12
  const slotPrecedingHours = [startHour + 1, startHour + 2];
  // Preceding-hour values for the 3 hours before the slot: e.g. 08:00, 09:00, 10:00
  const priorPrecedingHours = [startHour - 2, startHour - 1, startHour];

  const temps: number[] = [];
  const feelsLikes: number[] = [];
  const windSpeeds: number[] = [];
  const weatherCodes: number[] = [];
  const snowDepths: number[] = [];
  const visibilities: number[] = [];
  const cloudCovers: number[] = [];

  for (const h of instantHours) {
    const idx = indexMap.get(formatHourlyKey(date, h));
    const temp = readHourlyNumber(forecast.hourly.temperature_2m, idx);
    const feels = readHourlyNumber(forecast.hourly.apparent_temperature, idx);
    const wind = readHourlyNumber(forecast.hourly.wind_speed_10m, idx);
    const code = readHourlyNumber(forecast.hourly.weather_code, idx);
    const snowDepth = readHourlyNumber(forecast.hourly.snow_depth, idx);
    const visibility = readHourlyNumber(forecast.hourly.visibility, idx);
    const cloud = readHourlyNumber(forecast.hourly.cloud_cover, idx);

    if (
      temp === null ||
      feels === null ||
      wind === null ||
      code === null ||
      snowDepth === null ||
      visibility === null ||
      cloud === null
    ) {
      return buildUnavailableSlot(date, startHour);
    }

    temps.push(temp);
    feelsLikes.push(feels);
    windSpeeds.push(wind);
    weatherCodes.push(code);
    snowDepths.push(snowDepth);
    visibilities.push(visibility);
    cloudCovers.push(cloud);
  }

  const rainProbs: number[] = [];
  const slotRainMms: number[] = [];
  const slotSnowCms: number[] = [];
  const gusts: number[] = [];

  for (const h of slotPrecedingHours) {
    const idx = indexMap.get(formatHourlyKey(date, h));
    const prob = readHourlyNumber(forecast.hourly.precipitation_probability, idx);
    const rain = readHourlyNumber(forecast.hourly.rain, idx);
    const showers = readHourlyNumber(forecast.hourly.showers, idx);
    const snow = readHourlyNumber(forecast.hourly.snowfall, idx);
    const gust = readHourlyNumber(forecast.hourly.wind_gusts_10m, idx);

    if (
      prob === null ||
      rain === null ||
      showers === null ||
      snow === null ||
      gust === null
    ) {
      return buildUnavailableSlot(date, startHour);
    }

    rainProbs.push(prob);
    slotRainMms.push(rain + showers);
    slotSnowCms.push(snow);
    gusts.push(gust);
  }

  let priorRainMm = 0;
  for (const h of priorPrecedingHours) {
    const idx = indexMap.get(formatHourlyKey(date, h));
    const rain = readHourlyNumber(forecast.hourly.rain, idx);
    const showers = readHourlyNumber(forecast.hourly.showers, idx);
    if (rain === null || showers === null) {
      return buildUnavailableSlot(date, startHour);
    }
    priorRainMm += rain + showers;
  }

  const metrics: SlotMetrics = {
    avgTempC: average(temps),
    avgFeelsLikeC: average(feelsLikes),
    maxRainProbPct: Math.max(...rainProbs),
    totalRainMm: slotRainMms.reduce((sum, v) => sum + v, 0),
    totalSnowfallCm: slotSnowCms.reduce((sum, v) => sum + v, 0),
    avgWindSpeedKmh: average(windSpeeds),
    maxGustKmh: Math.max(...gusts),
    minVisibilityM: Math.min(...visibilities),
    avgCloudCoverPct: average(cloudCovers),
    maxSnowDepthM: Math.max(...snowDepths),
    priorRainMm,
    sunsetTime: sunsetRaw!,
  };

  const penalties: PenaltyItem[] = [];

  // 1. Rain probability above 20%: up to 30 points
  if (metrics.maxRainProbPct > SCORING_CONFIG.rainProbThresholdPct) {
    const ratio =
      (metrics.maxRainProbPct - SCORING_CONFIG.rainProbThresholdPct) /
      (100 - SCORING_CONFIG.rainProbThresholdPct);
    const pts = clamp(
      ratio * SCORING_CONFIG.rainProbMaxPenalty,
      0,
      SCORING_CONFIG.rainProbMaxPenalty
    );
    penalties.push({
      key: "rain_prob",
      points: pts,
      shortReason: `${Math.round(metrics.maxRainProbPct)}% chance of rain`,
    });
  }

  // 2. Actual liquid rain in the slot (> 0.2 mm: 15, > 2 mm: 30)
  if (metrics.totalRainMm > SCORING_CONFIG.rainHeavyThresholdMm) {
    penalties.push({
      key: "rain_amount",
      points: SCORING_CONFIG.rainHeavyPenalty,
      shortReason: `Rain (${metrics.totalRainMm.toFixed(1)} mm)`,
    });
  } else if (metrics.totalRainMm > SCORING_CONFIG.rainLightThresholdMm) {
    penalties.push({
      key: "rain_amount",
      points: SCORING_CONFIG.rainLightPenalty,
      shortReason: "Light rain",
    });
  }

  // 3. Snowfall (> 0 cm: 20, > 1 cm: 40)
  if (metrics.totalSnowfallCm > SCORING_CONFIG.snowHeavyThresholdCm) {
    penalties.push({
      key: "snowfall",
      points: SCORING_CONFIG.snowHeavyPenalty,
      shortReason: `Snow (${metrics.totalSnowfallCm.toFixed(1)} cm)`,
    });
  } else if (metrics.totalSnowfallCm > SCORING_CONFIG.snowAnyThresholdCm) {
    penalties.push({
      key: "snowfall",
      points: SCORING_CONFIG.snowAnyPenalty,
      shortReason: "Light snow",
    });
  }

  // 4. Feels-like cold (< 12°C: 1.5/deg, max 35) or heat (> 24°C: 2/deg, max 30)
  if (metrics.avgFeelsLikeC < SCORING_CONFIG.coldThresholdC) {
    const pts = Math.min(
      SCORING_CONFIG.coldMaxPenalty,
      (SCORING_CONFIG.coldThresholdC - metrics.avgFeelsLikeC) *
        SCORING_CONFIG.coldPenaltyPerDeg
    );
    penalties.push({
      key: "cold",
      points: pts,
      shortReason: `Feels like ${Math.round(metrics.avgFeelsLikeC)}°C`,
    });
  } else if (metrics.avgFeelsLikeC > SCORING_CONFIG.heatThresholdC) {
    const pts = Math.min(
      SCORING_CONFIG.heatMaxPenalty,
      (metrics.avgFeelsLikeC - SCORING_CONFIG.heatThresholdC) *
        SCORING_CONFIG.heatPenaltyPerDeg
    );
    penalties.push({
      key: "heat",
      points: pts,
      shortReason: `Hot (feels ${Math.round(metrics.avgFeelsLikeC)}°C)`,
    });
  }

  // 5. Wind gusts above 30 km/h: 0.5 per km/h, max 20
  if (metrics.maxGustKmh > SCORING_CONFIG.gustThresholdKmh) {
    const pts = Math.min(
      SCORING_CONFIG.gustMaxPenalty,
      (metrics.maxGustKmh - SCORING_CONFIG.gustThresholdKmh) *
        SCORING_CONFIG.gustPenaltyPerKmh
    );
    penalties.push({
      key: "gusts",
      points: pts,
      shortReason: `Gusts ${Math.round(metrics.maxGustKmh)} km/h`,
    });
  }

  // 6. Part of the slot after sunset: up to 30
  const slotStartMin = slotDef.startHour * 60;
  const slotEndMin = slotDef.endHour * 60;
  const slotDurationMin = slotEndMin - slotStartMin;
  const darkMinutes = clamp(
    slotEndMin - Math.max(slotStartMin, sunsetParsed.minutesFromMidnight),
    0,
    slotDurationMin
  );
  if (darkMinutes > 0) {
    const pts = (darkMinutes / slotDurationMin) * SCORING_CONFIG.sunsetMaxPenalty;
    penalties.push({
      key: "sunset",
      points: pts,
      shortReason:
        darkMinutes >= slotDurationMin ? "After sunset" : "Gets dark early",
    });
  }

  // 7. Fog: 10 points
  const hasFogCode = weatherCodes.some((c) =>
    SCORING_CONFIG.fogWeatherCodes.includes(c)
  );
  const hasLowVisibility =
    metrics.minVisibilityM < SCORING_CONFIG.fogVisibilityThresholdM;
  if (hasFogCode || hasLowVisibility) {
    penalties.push({
      key: "fog",
      points: SCORING_CONFIG.fogPenalty,
      shortReason: "Foggy",
    });
  }

  // 8. Rain in the 3 hours before slot OR snow on the ground: 10 points (muddy floors)
  const hasPriorRain = metrics.priorRainMm > SCORING_CONFIG.priorRainThresholdMm;
  const hasSnowOnGround =
    metrics.maxSnowDepthM > SCORING_CONFIG.snowDepthThresholdM;
  if (hasPriorRain || hasSnowOnGround) {
    penalties.push({
      key: "muddy",
      points: SCORING_CONFIG.muddyFloorPenalty,
      shortReason: hasSnowOnGround ? "Snow on ground" : "Wet from earlier rain",
    });
  }

  // 9. Heavy cloud: 5 points
  if (metrics.avgCloudCoverPct >= SCORING_CONFIG.heavyCloudThresholdPct) {
    penalties.push({
      key: "cloud",
      points: SCORING_CONFIG.heavyCloudPenalty,
      shortReason: "Overcast",
    });
  }

  // Hard caps
  const hasFreezingRain = weatherCodes.some((c) =>
    SCORING_CONFIG.freezingRainCodes.includes(c)
  );
  const hasThunderstorm = weatherCodes.some((c) =>
    SCORING_CONFIG.thunderstormCodes.includes(c)
  );

  let hardCap: number | null = null;
  let hardCapReason: string | null = null;

  if (hasFreezingRain) {
    hardCap = SCORING_CONFIG.freezingRainMaxScore;
    hardCapReason = "Freezing rain risk";
  }
  if (hasThunderstorm) {
    if (hardCap === null || SCORING_CONFIG.thunderstormMaxScore < hardCap) {
      hardCap = SCORING_CONFIG.thunderstormMaxScore;
      hardCapReason = "Thunderstorm risk";
    }
  }

  const totalPenalty = penalties.reduce((sum, p) => sum + p.points, 0);
  let rawScore = clamp(
    SCORING_CONFIG.baseScore - totalPenalty,
    SCORING_CONFIG.minScore,
    SCORING_CONFIG.maxScore
  );

  if (hardCap !== null) {
    rawScore = Math.min(rawScore, hardCap);
  }

  const finalScore = Math.round(rawScore);
  const label = getLabelForScore(finalScore);
  const reason = buildReasonText(penalties, hardCapReason, metrics);

  const result: AvailableScoredSlot = {
    status: "available",
    date,
    startHour,
    slotSlug: slotDef.slug,
    slotLabel: slotDef.label,
    score: finalScore,
    label,
    reason,
    penalties,
    hardCapReason,
    metrics,
  };

  return result;
}

/**
 * Scores all 4 slots across each day returned in the Open-Meteo daily array.
 */
export function scoreForecastDays(forecast: OpenMeteoForecast): DayForecast[] {
  const indexMap = buildHourlyIndexMap(forecast.hourly);
  const startHours: SlotStartHour[] = [10, 12, 14, 16];

  return forecast.daily.time.map((date, idx) => ({
    date,
    sunrise: forecast.daily.sunrise[idx] ?? null,
    sunset: forecast.daily.sunset[idx] ?? null,
    slots: startHours.map((hour) => scoreSlot(forecast, date, hour, indexMap)),
  }));
}

/**
 * Ranks available slots from highest score to lowest score, breaking ties
 * by earlier date and then earlier start hour.
 */
export function rankAvailableSlots(slots: ScoredSlot[]): AvailableScoredSlot[] {
  return slots
    .filter((slot): slot is AvailableScoredSlot => slot.status === "available")
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.startHour - b.startHour;
    });
}

export function pickBestSlot(slots: ScoredSlot[]): AvailableScoredSlot | null {
  const ranked = rankAvailableSlots(slots);
  return ranked[0] ?? null;
}
