import { describe, expect, it } from "vitest";
import {
  createShowingSchema,
  validateShowingTiming,
} from "@/lib/showingValidation";

describe("Saved showing validation", () => {
  const torontoNow = { date: "2026-11-30", hour: 12, minute: 15 };

  it("trims valid inputs and enforces allowed city and slot values", () => {
    const res = createShowingSchema.safeParse({
      city: "mississauga",
      address: "  123 Hurontario St  ",
      date: "2026-12-01",
      startHour: 14,
      agentName: "  Maya Patel  ",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.address).toBe("123 Hurontario St");
      expect(res.data.agentName).toBe("Maya Patel");
    }
  });

  it("rejects invalid city, invalid slot, and blank/too-short text", () => {
    expect(
      createShowingSchema.safeParse({
        city: "ottawa",
        address: "123 Main St",
        date: "2026-12-01",
        startHour: 10,
        agentName: "Alex",
      }).success
    ).toBe(false);

    expect(
      createShowingSchema.safeParse({
        city: "toronto",
        address: "123 Main St",
        date: "2026-12-01",
        startHour: 11,
        agentName: "Alex",
      }).success
    ).toBe(false);

    expect(
      createShowingSchema.safeParse({
        city: "toronto",
        address: "   ",
        date: "2026-12-01",
        startHour: 10,
        agentName: "Alex",
      }).success
    ).toBe(false);
  });

  it("rejects dates outside the 7-day forecast window and past slots", () => {
    expect(validateShowingTiming("2026-11-29", 14, torontoNow)).not.toBeNull();
    expect(validateShowingTiming("2026-12-07", 14, torontoNow)).not.toBeNull();
    // 12-2 slot has already started at 12:15 Toronto time
    expect(validateShowingTiming("2026-11-30", 12, torontoNow)).not.toBeNull();
    // 2-4 slot (14) today is still upcoming
    expect(validateShowingTiming("2026-11-30", 14, torontoNow)).toBeNull();
    // Day 7 (today + 6 days) is valid
    expect(validateShowingTiming("2026-12-06", 10, torontoNow)).toBeNull();
  });
});
