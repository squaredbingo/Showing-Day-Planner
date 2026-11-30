import { describe, expect, it } from "vitest";
import { evaluateShowingForecastStatus } from "@/lib/showingStatus";
import type { AvailableScoredSlot, UnavailableScoredSlot } from "@/lib/types";

function makeAvailableSlot(
  score: number,
  label: AvailableScoredSlot["label"]
): AvailableScoredSlot {
  return {
    status: "available",
    date: "2026-06-15",
    startHour: 10,
    slotSlug: "10-12",
    slotLabel: "10:00 AM – 12:00 PM",
    score,
    label,
    reason: "Test reason",
    penalties: [],
    hardCapReason: null,
    metrics: {
      avgTempC: 18,
      avgFeelsLikeC: 18,
      maxRainProbPct: 10,
      totalRainMm: 0,
      totalSnowfallCm: 0,
      avgWindSpeedKmh: 10,
      maxGustKmh: 15,
      minVisibilityM: 20000,
      avgCloudCoverPct: 20,
      maxSnowDepthM: 0,
      priorRainMm: 0,
      sunsetTime: "2026-06-15T20:30",
    },
  };
}

describe("Saved showing forecast change evaluation", () => {
  it("flags turned_bad when slot was not Poor at booking and is Poor now", () => {
    const res = evaluateShowingForecastStatus(
      68,
      "Good",
      makeAvailableSlot(44, "Poor")
    );
    expect(res.status).toBe("turned_bad");
  });

  it("flags turned_bad when score drops 25+ points even if not Poor", () => {
    const res = evaluateShowingForecastStatus(
      95,
      "Great",
      makeAvailableSlot(70, "Good")
    );
    expect(res.status).toBe("turned_bad");
    expect(res.scoreDelta).toBe(-25);
  });

  it("does not flag turned_bad for a 24-point drop that stays Good/Fair", () => {
    const res = evaluateShowingForecastStatus(
      90,
      "Great",
      makeAvailableSlot(66, "Good")
    );
    expect(res.status).toBe("ok");
  });

  it("shows booked_poor separately when it was already Poor at booking", () => {
    const res = evaluateShowingForecastStatus(
      35,
      "Poor",
      makeAvailableSlot(30, "Poor")
    );
    expect(res.status).toBe("booked_poor");
  });

  it("flags turned_bad if booked Poor and score drops 25+ points further", () => {
    const res = evaluateShowingForecastStatus(
      40,
      "Poor",
      makeAvailableSlot(10, "Poor")
    );
    expect(res.status).toBe("turned_bad");
  });

  it("handles unavailable forecast without treating it as good or bad", () => {
    const unavailable: UnavailableScoredSlot = {
      status: "unavailable",
      date: "2026-06-15",
      startHour: 10,
      slotSlug: "10-12",
      slotLabel: "10:00 AM – 12:00 PM",
      score: null,
      label: null,
      reason: "Forecast unavailable",
    };
    expect(evaluateShowingForecastStatus(85, "Great", unavailable).status).toBe(
      "unavailable"
    );
    expect(evaluateShowingForecastStatus(85, "Great", null).status).toBe(
      "unavailable"
    );
  });
});
