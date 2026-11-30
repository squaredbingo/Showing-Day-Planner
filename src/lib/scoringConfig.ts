/**
 * Single configuration source for all weather scoring thresholds, penalties,
 * hard caps, and label cutoffs. Keeping these in one place makes tuning
 * transparent and easy to modify.
 */
export const SCORING_CONFIG = {
  baseScore: 100,
  minScore: 0,
  maxScore: 100,

  // Rain probability above 20%: linear up to 30 points at 100%
  rainProbThresholdPct: 20,
  rainProbMaxPenalty: 30,

  // Liquid rain (rain + showers) accumulated during the 2-hour slot
  rainLightThresholdMm: 0.2,
  rainLightPenalty: 15,
  rainHeavyThresholdMm: 2.0,
  rainHeavyPenalty: 30,

  // Snowfall accumulated during the 2-hour slot
  snowAnyThresholdCm: 0,
  snowAnyPenalty: 20,
  snowHeavyThresholdCm: 1.0,
  snowHeavyPenalty: 40,

  // Feels-like (apparent_temperature) average across the slot's 3 instant hours
  coldThresholdC: 12,
  coldPenaltyPerDeg: 1.5,
  coldMaxPenalty: 35,
  heatThresholdC: 24,
  heatPenaltyPerDeg: 2,
  heatMaxPenalty: 30,

  // Wind gusts above 30 km/h
  gustThresholdKmh: 30,
  gustPenaltyPerKmh: 0.5,
  gustMaxPenalty: 20,

  // Part of the 120-minute slot falling after sunset
  sunsetMaxPenalty: 30,

  // Fog: WMO fog codes (45, 48) or visibility below 1000 m
  fogWeatherCodes: [45, 48] as readonly number[],
  fogVisibilityThresholdM: 1000,
  fogPenalty: 10,

  // Muddy floors: rain in the 3 hours before slot OR snow on the ground
  priorRainHours: 3,
  priorRainThresholdMm: 0,
  snowDepthThresholdM: 0,
  muddyFloorPenalty: 10,

  // Heavy cloud: average cloud_cover >= 80%
  heavyCloudThresholdPct: 80,
  heavyCloudPenalty: 5,

  // Hard caps on severe weather WMO codes
  freezingRainCodes: [56, 57, 66, 67] as readonly number[],
  freezingRainMaxScore: 10,
  thunderstormCodes: [95, 96, 99] as readonly number[],
  thunderstormMaxScore: 15,

  // Score labels
  labels: {
    greatMin: 80,
    goodMin: 65,
    fairMin: 45,
  },

  // Plain-English wind descriptor cutoff for positive summaries
  lightWindMaxKmh: 18,
} as const;
