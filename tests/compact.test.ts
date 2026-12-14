import { describe, expect, it } from "vitest";
import { compactSaved, expandSaved, pack, unpack, type Saved } from "@/lib/compact";
import { computeStats, totalScore, type GameRecord } from "@/lib/progress";
import { dateForNumber } from "@/lib/daily";

function game(n: number): GameRecord {
  const round = {
    guesses: [
      { label: "Guadalajara", kind: "wrong" as const, sameCountry: false, distanceKm: 1200, direction: "NE" as const, at: [20.7, -103.3] as [number, number] },
      { label: "Medellín", kind: "correct" as const },
    ],
    status: "solved" as const,
    hint: "South America" as const,
    clue: "It's in the United States.",
    reveal: { id: "x", name: "Philadelphia", country: "United States", feature: "A grid between two rivers", insight: "y".repeat(230), at: [39.9, -75.2] as [number, number] },
  };
  return { number: n, rounds: [round, round, { ...round, guesses: [{ label: "—", kind: "pass" }, { label: "—", kind: "pass" }, { label: "—", kind: "pass" }], status: "missed" }], completedOn: dateForNumber(n) };
}

describe("saved progress over decades", () => {
  const days = 365 * 40;
  const daily: Record<number, GameRecord> = {};
  for (let n = 1; n <= days; n++) daily[n] = game(n);
  const big: Saved = { daily, replays: { 5: game(5), [days]: game(days) }, seenHelp: true };

  it("stays within the storage budget after 40 years of daily play", () => {
    expect(JSON.stringify(big).length).toBeGreaterThan(1_500_000);
    expect(JSON.stringify(compactSaved(big, days)).length).toBeLessThanOrEqual(1_500_000);
  });

  it("keeps scores, streaks and recent games intact", () => {
    const small = expandSaved(compactSaved(big, days));
    expect(computeStats(small.daily, days)).toEqual(computeStats(big.daily, days));
    for (const n of [1, 1000, days - 400, days]) expect(totalScore(small.daily[n])).toBe(totalScore(big.daily[n]));
    expect(small.daily[days]).toEqual(big.daily[days]);
    expect(small.daily[1].rounds[0].reveal?.name).toBe("Philadelphia");
  });

  it("packs a game into one line and back without changing its score or streak status", () => {
    const g = game(42);
    const back = unpack(42, pack(g));
    expect(totalScore(back)).toBe(totalScore(g));
    expect(back.completedOn).toBe(g.completedOn);
    expect(back.rounds.map((r) => r.reveal?.name)).toEqual(g.rounds.map((r) => r.reveal?.name));
    const late = unpack(42, pack({ ...g, completedOn: dateForNumber(50) }));
    expect(late.completedOn).not.toBe(dateForNumber(42));
  });

  it("leaves a small save alone", () => {
    const s: Saved = { daily: { 1: game(1) }, replays: {}, seenHelp: false };
    expect(compactSaved(s, 500)).toBe(s);
  });
});
