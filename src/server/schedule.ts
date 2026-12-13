import "server-only";
import type { CityChallenge, Difficulty, PublicChallenge, Reveal } from "@/lib/types";
import { dateForNumber, todayNumber } from "@/lib/daily";
import { CITIES } from "./data/cities";
import { imagesFor } from "./imagery";

export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

/**
 * Deterministic schedule. Each difficulty pool is shuffled once per "cycle"
 * (one pass through the pool) with a seeded PRNG, so any date maps to the
 * same three cities on every server, forever, as long as the bank is unchanged.
 */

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

const POOLS: Record<Difficulty, CityChallenge[]> = {
  easy: [],
  medium: [],
  hard: [],
};
for (const c of CITIES) POOLS[c.difficulty].push(c);
for (const d of DIFFICULTIES) POOLS[d].sort((a, b) => (a.slotId ?? a.id).localeCompare(b.slotId ?? b.id));

const shuffleCache = new Map<string, CityChallenge[]>();

function shuffledPool(difficulty: Difficulty, cycle: number): CityChallenge[] {
  const key = `${difficulty}:${cycle}`;
  const cached = shuffleCache.get(key);
  if (cached) return cached;
  const pool = [...POOLS[difficulty]];
  const rand = mulberry32(hashSeed(`birdbrain/${difficulty}/${cycle}`));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  shuffleCache.set(key, pool);
  return pool;
}

export function citiesForNumber(n: number): CityChallenge[] {
  return DIFFICULTIES.map((d) => {
    const size = POOLS[d].length;
    const index = n - 1;
    return shuffledPool(d, Math.floor(index / size))[index % size];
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
  return { id: c.id, name: c.name, country: c.country, feature: c.feature, insight: c.insight };
}
