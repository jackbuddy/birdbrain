import { describe, expect, it } from "vitest";
import { applyGuess, computeStats, openClue, isComplete, newGame, pointsFor, shareText, totalScore, type GameRecord } from "@/lib/progress";
import { dateForNumber } from "@/lib/daily";

function play(n: number, pattern: number[], completedOn = dateForNumber(n)): GameRecord {
  // pattern[i] = view the round was solved on (1-3), or 0 for missed
  let g = newGame(n);
  pattern.forEach((view, r) => {
    const misses = view === 0 ? 3 : view - 1;
    for (let i = 0; i < misses; i++) g = applyGuess(g, r, { label: `Miss${i}`, kind: "wrong" }, {}, completedOn);
    if (view) g = applyGuess(g, r, { label: "Hit", kind: "correct" }, {}, completedOn);
  });
  return g;
}

describe("scoring", () => {
  it("awards 3/2/1/0 by view", () => {
    const g = play(5, [1, 2, 0]);
    expect(g.rounds.map(pointsFor)).toEqual([3, 2, 0]);
    expect(totalScore(g)).toBe(5);
    expect(isComplete(g)).toBe(true);
    expect(totalScore(play(5, [1, 1, 1]))).toBe(9);
    expect(totalScore(play(5, [3, 3, 3]))).toBe(3);
  });

  it("keeps the hint and only shows the clue once opened", () => {
    let g = newGame(5);
    g = applyGuess(g, 0, { label: "Lyon", kind: "wrong" }, { hint: "Europe" }, "2026-12-05");
    expect(g.rounds[0].hint).toBe("Europe");
    g = openClue(g, 0);
    expect(g.rounds[0].clueOpened).toBeFalsy();
    g = applyGuess(g, 0, { label: "Nice", kind: "wrong" }, { hint: "Europe", clue: "It's in France." }, "2026-12-05");
    expect(g.rounds[0].clue).toBe("It's in France.");
    expect(g.rounds[0].clueOpened).toBeFalsy();
    g = openClue(g, 0);
    expect(g.rounds[0].clueOpened).toBe(true);
  });

  it("ignores guesses on finished rounds", () => {
    let g = play(5, [1, 0, 0]);
    g = applyGuess(g, 0, { label: "Late", kind: "wrong" }, {}, "2026-12-05");
    expect(g.rounds[0].guesses).toHaveLength(1);
  });

  it("produces spoiler-free share text", () => {
    const text = shareText(play(12, [1, 2, 3]), ["easy", "medium", "hard"], "https://example.com");
    expect(text).toContain("Birdbrain No. 012 · 6/9");
    expect(text).toContain("🟦🟦🟦");
    expect(text).not.toContain("Hit");
  });
});

describe("streaks", () => {
  it("counts consecutive on-time completions through today or yesterday", () => {
    const daily = { 8: play(8, [1, 1, 1]), 9: play(9, [1, 1, 1]), 10: play(10, [2, 2, 2]) };
    expect(computeStats(daily, 10).streak).toBe(3);
    expect(computeStats(daily, 11).streak).toBe(3); // today not played yet
    expect(computeStats(daily, 12).streak).toBe(0); // missed a day
    expect(computeStats(daily, 12).bestStreak).toBe(3);
    expect(computeStats(daily, 12).bestScore).toBe(9);
  });

  it("does not count puzzles finished late", () => {
    const daily = { 9: play(9, [1, 1, 1]), 10: play(10, [1, 1, 1], dateForNumber(11)) };
    expect(computeStats(daily, 10).streak).toBe(1); // 9 still counts; 10 does not
    expect(computeStats(daily, 11).streak).toBe(0);
    expect(computeStats(daily, 10).played).toBe(2);
  });
});
