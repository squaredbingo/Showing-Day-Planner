import type {
  ForecastLabel,
  ScoredSlot,
  ShowingStatusResult,
} from "./types";

export const FORECAST_TURNED_BAD_DROP_POINTS = 25;

/**
 * Compares the forecast snapshot captured at booking time against the
 * current forecast for that same date and slot.
 */
export function evaluateShowingForecastStatus(
  bookedScore: number,
  bookedLabel: ForecastLabel,
  currentSlot: ScoredSlot | null
): ShowingStatusResult {
  if (!currentSlot || currentSlot.status === "unavailable") {
    return {
      status: "unavailable",
      scoreDelta: null,
      message: "Current forecast unavailable",
    };
  }

  const scoreDelta = currentSlot.score - bookedScore;
  const turnedPoor = bookedLabel !== "Poor" && currentSlot.label === "Poor";
  const droppedSharply =
    bookedScore - currentSlot.score >= FORECAST_TURNED_BAD_DROP_POINTS;

  if (turnedPoor || droppedSharply) {
    return {
      status: "turned_bad",
      scoreDelta,
      message: `Forecast turned bad (${bookedScore} → ${currentSlot.score})`,
    };
  }

  if (bookedLabel === "Poor") {
    return {
      status: "booked_poor",
      scoreDelta,
      message: "Booked during poor forecast",
    };
  }

  return {
    status: "ok",
    scoreDelta,
    message: "Forecast still looks good",
  };
}
