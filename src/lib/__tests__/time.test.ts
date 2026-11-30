import { describe, expect, it } from "vitest";
import {
  addDaysToDate,
  formatDateHeading,
  formatHourlyKey,
  formatLocalTime12h,
  formatUtcTimestampInToronto,
  getTorontoNow,
  isDateWithinForecastWindow,
  isSlotStarted,
  parseLocalDateTime,
} from "@/lib/time";

describe("Toronto time utilities", () => {
  it("converts late-night UTC to the previous calendar day in Toronto (EDT summer)", () => {
    // 2026-07-15T02:30:00Z is 2026-07-14 22:30 EDT (UTC-4)
    const instant = new Date("2026-07-15T02:30:00Z");
    const toronto = getTorontoNow(instant);
    expect(toronto).toEqual({ date: "2026-07-14", hour: 22, minute: 30 });
  });

  it("handles midnight in Toronto without returning hour 24", () => {
    // 2026-01-15T05:05:00Z is 2026-01-15 00:05 EST (UTC-5)
    const instant = new Date("2026-01-15T05:05:00Z");
    const toronto = getTorontoNow(instant);
    expect(toronto).toEqual({ date: "2026-01-15", hour: 0, minute: 5 });
  });

  it("handles spring-forward DST transition accurately", () => {
    // 2026-03-08: DST starts at 2:00 AM EST -> 3:00 AM EDT
    const beforeSpring = getTorontoNow(new Date("2026-03-08T06:59:00Z"));
    const afterSpring = getTorontoNow(new Date("2026-03-08T07:01:00Z"));
    expect(beforeSpring).toEqual({ date: "2026-03-08", hour: 1, minute: 59 });
    expect(afterSpring).toEqual({ date: "2026-03-08", hour: 3, minute: 1 });
  });

  it("handles fall-back DST transition accurately", () => {
    // 2026-11-01: 05:30Z is 01:30 EDT; 06:30Z is 01:30 EST
    const first = getTorontoNow(new Date("2026-11-01T05:30:00Z"));
    const second = getTorontoNow(new Date("2026-11-01T06:30:00Z"));
    expect(first).toEqual({ date: "2026-11-01", hour: 1, minute: 30 });
    expect(second).toEqual({ date: "2026-11-01", hour: 1, minute: 30 });
  });

  it("hides slots that have already started in Toronto", () => {
    const now = { date: "2026-11-30", hour: 12, minute: 0 };
    expect(isSlotStarted("2026-11-29", 16, now)).toBe(true);
    expect(isSlotStarted("2026-11-30", 10, now)).toBe(true);
    expect(isSlotStarted("2026-11-30", 12, now)).toBe(true);
    expect(isSlotStarted("2026-11-30", 14, now)).toBe(false);
    expect(isSlotStarted("2026-12-01", 10, now)).toBe(false);
  });

  it("parses offset-less timestamps and formats hourly keys", () => {
    expect(parseLocalDateTime("2026-11-30T16:43")).toEqual({
      date: "2026-11-30",
      hour: 16,
      minute: 43,
      minutesFromMidnight: 1003,
    });
    expect(parseLocalDateTime("bad-date")).toBeNull();
    expect(formatHourlyKey("2026-11-30", 8)).toBe("2026-11-30T08:00");
    expect(formatLocalTime12h("2026-11-30T16:43")).toBe("4:43 PM");
  });

  it("adds days across month/year boundaries and validates 7-day window", () => {
    expect(addDaysToDate("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDaysToDate("2026-12-30", 3)).toBe("2027-01-02");
    expect(isDateWithinForecastWindow("2026-11-30", "2026-11-30", 7)).toBe(true);
    expect(isDateWithinForecastWindow("2026-12-06", "2026-11-30", 7)).toBe(true);
    expect(isDateWithinForecastWindow("2026-12-07", "2026-11-30", 7)).toBe(false);
    expect(isDateWithinForecastWindow("2026-11-29", "2026-11-30", 7)).toBe(false);
  });

  it("formats readable headings with Today and Tomorrow prefixes", () => {
    expect(formatDateHeading("2026-11-30", "2026-11-30")).toContain("Today");
    expect(formatDateHeading("2026-12-01", "2026-11-30")).toContain("Tomorrow");
  });

  it("formats UTC cache timestamps in Toronto time", () => {
    const formatted = formatUtcTimestampInToronto("2026-07-15T02:30:00Z");
    expect(formatted).toContain("Jul 14");
    expect(formatted).toContain("ET");
  });
});
