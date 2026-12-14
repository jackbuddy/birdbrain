import "server-only";
import type { CityChallenge, Difficulty, PublicChallenge, Reveal } from "@/lib/types";
import { dateForNumber, todayNumber } from "@/lib/daily";
import { CITIES } from "./data/cities";
import { imagesFor } from "./imagery";

export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

/**
 * Deterministic schedule. Each difficulty pool is shuffled once per "cycle"
 * (one pass through the pool) with a seeded PRNG, so any date maps to the
 * same three cities on every server, forever.
 *
 * Adding cities would change that order, so cities join in "eras". Era k covers
 * puzzles from ERA_STARTS[k] onward and draws from every city whose `era` is at
 * most k. Puzzles before an era starts keep the order they always had. To add
 * cities: give them `era: ERA_STARTS.length` and append a start number that is
 * still in the future when the change ships (a few days ahead is safest).
 */
export const ERA_STARTS = [1, 16];

function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function poolFor(difficulty: Difficulty, era: number): CityChallenge[] {
  return CITIES.filter((c) => c.difficulty === difficulty && (c.era ?? 0) <= era).sort((a, b) =>
    (a.slotId ?? a.id).localeCompare(b.slotId ?? b.id),
  );
}

const POOLS = ERA_STARTS.map((_, era) => ({
  easy: poolFor("easy", era),
  medium: poolFor("medium", era),
  hard: poolFor("hard", era),
}));

const shuffleCache = new Map<string, CityChallenge[]>();

function shuffledPool(difficulty: Difficulty, era: number, cycle: number): CityChallenge[] {
  const key = `${difficulty}:${era}:${cycle}`;
  const cached = shuffleCache.get(key);
  if (cached) return cached;
  let pool = [...POOLS[era][difficulty]];
  // Era 0 keeps its original seed, so the first puzzles stay exactly as published.
  const seed = era === 0 ? `birdbrain/${difficulty}/${cycle}` : `birdbrain/${difficulty}/era${era}/${cycle}`;
  const rand = mulberry32(hashSeed(seed));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  if (era > 0) {
    // Cities served shortly before this cycle began go to its back, so a city never comes
    // round again a few days later: not across a cycle boundary, and not when an era
    // starts (then the window is a whole pool's length, as the old order is unknown).
    const size = pool.length;
    const cycleStart = ERA_STARTS[era] + cycle * size;
    const window = cycle === 0 ? size : Math.floor(size / 2);
    const tier = DIFFICULTIES.indexOf(difficulty);
    const recent = new Set<string>();
    for (let n = Math.max(1, cycleStart - window); n < cycleStart; n++) recent.add(citiesForNumber(n)[tier].id);
    pool = [...pool.filter((c) => !recent.has(c.id)), ...pool.filter((c) => recent.has(c.id))];
  }
  shuffleCache.set(key, pool);
  return pool;
}

function eraFor(n: number): number {
  let era = 0;
  for (let k = 0; k < ERA_STARTS.length; k++) if (n >= ERA_STARTS[k]) era = k;
  return era;
}

export function citiesForNumber(n: number): CityChallenge[] {
  const era = eraFor(n);
  return DIFFICULTIES.map((d) => {
    const size = POOLS[era][d].length;
    const index = n - ERA_STARTS[era];
    return shuffledPool(d, era, Math.floor(index / size))[index % size];
  });
}

export function isPlayable(n: number, now: Date = new Date()): boolean {
  return Number.isInteger(n) && n >= 1 && n <= todayNumber(now);
}

export function publicChallenge(n: number): PublicChallenge {
  return {
    number: n,
    date: dateForNumber(n),
    rounds: citiesForNumber(n).map((c, index) => ({
      index,
      difficulty: c.difficulty,
      ...imagesFor(c),
    })),
  };
}

/** The bigger clue for the last view: the country, unless that would give the city away. */
/** Country names that read naturally with "the" in front. */
const THE_COUNTRIES = /^(United |Netherlands$|Czech Republic$|Philippines$|Bahamas$)/;

export function clueFor(c: CityChallenge): string {
  if (c.clue) return c.clue;
  return `It's in ${THE_COUNTRIES.test(c.country) ? "the " : ""}${c.country}.`;
}

export function revealFor(c: CityChallenge): Reveal {
  const at: [number, number] = [Math.round(c.center[1] * 10) / 10, Math.round(c.center[0] * 10) / 10];
  return { id: c.id, name: c.name, country: c.country, feature: c.feature, insight: c.insight, at };
}
