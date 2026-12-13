import { describe, expect, it } from "vitest";
import { dateForNumber, nextResetAt, numberForDate, puzzleDate, todayNumber } from "@/lib/daily";

describe("daily calendar", () => {
  it("numbers puzzles from the epoch", () => {
    expect(numberForDate("2026-12-01")).toBe(1);
    expect(numberForDate("2026-12-12")).toBe(12);
    expect(dateForNumber(12)).toBe("2026-12-12");
    expect(dateForNumber(numberForDate("2027-03-14"))).toBe("2027-03-14");
  });

  it("uses Los Angeles midnight, not UTC", () => {
    // 07:59 UTC on Dec 13 is still 23:59 Dec 12 in LA (PST, UTC-8).
    expect(puzzleDate(new Date("2026-12-13T07:59:00Z"))).toBe("2026-12-12");
    expect(puzzleDate(new Date("2026-12-13T08:00:00Z"))).toBe("2026-12-13");
    expect(todayNumber(new Date("2026-12-13T07:59:59Z"))).toBe(12);
  });

  it("handles daylight saving time boundaries", () => {
    // PDT (UTC-7) in summer: midnight is 07:00 UTC.
    expect(puzzleDate(new Date("2027-07-04T06:59:00Z"))).toBe("2027-07-03");
    expect(puzzleDate(new Date("2027-07-04T07:00:00Z"))).toBe("2027-07-04");
    // Spring forward 2027-03-14: the day is 23 hours long; the next reset is 07:00 UTC on the 15th.
    expect(nextResetAt(new Date("2027-03-14T12:00:00Z")).toISOString()).toBe("2027-03-15T07:00:00.000Z");
    // The reset before spring forward is still PST: 08:00 UTC on the 14th.
    expect(nextResetAt(new Date("2027-03-13T20:00:00Z")).toISOString()).toBe("2027-03-14T08:00:00.000Z");
    // Fall back 2027-11-07: the reset after it is PST again.
    expect(nextResetAt(new Date("2027-11-07T12:00:00Z")).toISOString()).toBe("2027-11-08T08:00:00.000Z");
    expect(nextResetAt(new Date("2027-11-06T12:00:00Z")).toISOString()).toBe("2027-11-07T07:00:00.000Z");
  });

  it("computes the next reset in winter", () => {
    expect(nextResetAt(new Date("2026-12-12T20:00:00Z")).toISOString()).toBe("2026-12-13T08:00:00.000Z");
  });
});
