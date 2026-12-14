import type { Continent, Difficulty, Reveal } from "./types";
import type { Compass } from "./geo";
import { dateForNumber } from "./daily";

/** Pure game-progress model: no React, no storage. */

export const VIEWS_PER_ROUND = 3;
export const ROUNDS_PER_DAY = 3;
export const MAX_SCORE = VIEWS_PER_ROUND * ROUNDS_PER_DAY;

export interface GuessEntry {
  /** Display text: the recognised city name, or "—" for a skipped view. */
  label: string;
  kind: "wrong" | "pass" | "correct";
  sameCountry?: boolean;
  /** Rounded km from this guess to the answer (0 = under 30 km). */
  distanceKm?: number;
  /** Compass point from this guess toward the answer. */
  direction?: Compass;
  /** Where the guessed city is, [lat, lng] to 0.1°, for the results map. */
  at?: [number, number];
}

export interface RoundProgress {
  guesses: GuessEntry[];
  status: "playing" | "solved" | "missed";
  hint?: Continent;
  /** Bigger clue, available on the last view. */
  clue?: string;
  /** Whether the player opened the bigger clue. */
  clueOpened?: boolean;
  reveal?: Reveal;
}

export interface GameRecord {
  number: number;
  rounds: RoundProgress[];
  /** Puzzle date on which the game was completed, if it was. */
  completedOn?: string;
}

export function newGame(number: number): GameRecord {
  return {
    number,
    rounds: Array.from({ length: ROUNDS_PER_DAY }, () => ({ guesses: [], status: "playing" as const })),
  };
}

export function pointsFor(round: RoundProgress): number {
  if (round.status !== "solved") return 0;
  return VIEWS_PER_ROUND + 1 - round.guesses.length;
}

/** Points the round is worth if answered on the current view. */
export function pointsAvailable(round: RoundProgress): number {
  return Math.max(0, VIEWS_PER_ROUND - round.guesses.length);
}

/** Zero-based view the player is looking at. */
export function viewIndex(round: RoundProgress): number {
  return Math.min(round.guesses.length, VIEWS_PER_ROUND - 1);
}

export function currentRoundIndex(game: GameRecord): number {
  const i = game.rounds.findIndex((r) => r.status === "playing");
  return i === -1 ? ROUNDS_PER_DAY : i;
}

export function isComplete(game: GameRecord): boolean {
  return game.rounds.every((r) => r.status !== "playing");
}

export function totalScore(game: GameRecord): number {
  return game.rounds.reduce((sum, r) => sum + pointsFor(r), 0);
}

export function applyGuess(
  game: GameRecord,
  roundIndex: number,
  entry: GuessEntry,
  extras: { hint?: Continent; clue?: string; reveal?: Reveal },
  today: string,
): GameRecord {
  const rounds = game.rounds.map((r, i) => {
    if (i !== roundIndex || r.status !== "playing") return r;
    const guesses = [...r.guesses, entry];
    const status: RoundProgress["status"] =
      entry.kind === "correct" ? "solved" : guesses.length >= VIEWS_PER_ROUND ? "missed" : "playing";
    return { ...r, guesses, status, hint: extras.hint ?? r.hint, clue: extras.clue ?? r.clue, reveal: extras.reveal ?? r.reveal };
  });
  const next: GameRecord = { ...game, rounds };
  if (isComplete(next) && !next.completedOn) next.completedOn = today;
  return next;
}

export function openClue(game: GameRecord, roundIndex: number): GameRecord {
  return {
    ...game,
    rounds: game.rounds.map((r, i) => (i === roundIndex && r.clue ? { ...r, clueOpened: true } : r)),
  };
}

export function completedOnTime(game: GameRecord): boolean {
  return isComplete(game) && game.completedOn === dateForNumber(game.number);
}

export interface Stats {
  played: number;
  streak: number;
  bestStreak: number;
  bestScore: number | null;
}

/**
 * A streak counts consecutive puzzles completed on their own day.
 * Today's unfinished puzzle doesn't break a streak that ran through yesterday.
 */
export function computeStats(daily: Record<number, GameRecord>, today: number): Stats {
  const done = Object.values(daily).filter(isComplete);
  const onTime = new Set(done.filter(completedOnTime).map((g) => g.number));

  let streak = 0;
  for (let n = onTime.has(today) ? today : today - 1; onTime.has(n); n--) streak++;

  let bestStreak = 0;
  let run = 0;
  for (const n of [...onTime].sort((a, b) => a - b)) {
    run = onTime.has(n - 1) ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
  }

  return {
    played: done.length,
    streak,
    bestStreak,
    bestScore: done.length ? Math.max(...done.map(totalScore)) : null,
  };
}

const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
export const difficultyLabel = (d: Difficulty) => DIFFICULTY_LABEL[d];

export function verdictLine(score: number): string {
  if (score === MAX_SCORE) return "Flawless. Do you moonlight as a pigeon?";
  if (score >= 7) return "Sharp eyes. Very little gets past you.";
  if (score >= 4) return "A solid flight. Good instincts.";
  if (score >= 1) return "A bit of a flap, but you landed it.";
  return "Lost in the clouds today. Tomorrow’s a new sky.";
}

/** Spoiler-free share text. */
export function shareText(game: GameRecord, difficulties: Difficulty[], url: string): string {
  const lines = game.rounds.map((r, i) => {
    const pts = pointsFor(r);
    const squares = "🟦".repeat(pts) + "⬜".repeat(VIEWS_PER_ROUND - pts);
    return `${DIFFICULTY_LABEL[difficulties[i]].padEnd(6, " ")} ${squares}`;
  });
  return [`Birdbrain No. ${String(game.number).padStart(3, "0")} · ${totalScore(game)}/${MAX_SCORE}`, ...lines, url].join("\n");
}
