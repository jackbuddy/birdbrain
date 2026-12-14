import "server-only";
import type { CityChallenge, Difficulty, PublicChallenge, Reveal } from "@/lib/types";
import { dateForNumber, todayNumber } from "@/lib/daily";
import { CITIES } from "./data/cities";
import { imagesFor } from "./imagery";

export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

/**
 * Deterministic schedule: any puzzle number maps to the same three cities on every server,
 * forever, with no upkeep.
 *
 * Cities join in "eras". Era k covers puzzles from ERA_STARTS[k] onward and draws from every
 * city whose `era` is at most k; puzzles before an era starts keep the cities they always had.
 * To add cities: give them `era: ERA_STARTS.length` and append a start number that is still in
 * the future when the change ships (a few days ahead is safest).
 *
 * Era 0 (puzzles 1–15) is a plain seeded shuffle per tier, kept exactly as published.
 * From era 1 on, days are built in order, one after another:
 *  - each tier goes through its pool once per cycle, in a fresh seeded order each cycle;
 *  - a city never comes back within MIN_GAP days;
 *  - if a day's three cities have been served together before, one city is swapped with a later
 *    slot of its own cycle, so no two days share all three cities (possible for as long as unused
 *    combinations remain: about 63 × 64 × 63 days, nearly 700 years);
 *  - each time a city comes back its view is turned a further quarter-turn (`headings`), so even
 *    beyond that no day looks like another.
 */
export const ERA_STARTS = [1, 16];

/** Fewest days before a city may come round again in its tier. */
export const MIN_GAP = 40;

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

function shuffle<T>(items: T[], seed: string): T[] {
  const out = [...items];
  const rand = mulberry32(hashSeed(seed));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function poolFor(difficulty: Difficulty, era: number): CityChallenge[] {
  return CITIES.filter((c) => c.difficulty === difficulty && (c.era ?? 0) <= era).sort((a, b) =>
    (a.slotId ?? a.id).localeCompare(b.slotId ?? b.id),
  );
}

const POOLS = ERA_STARTS.map((_, era) => DIFFICULTIES.map((d) => poolFor(d, era)));

function eraFor(n: number): number {
  let era = 0;
  for (let k = 0; k < ERA_STARTS.length; k++) if (n >= ERA_STARTS[k]) era = k;
  return era;
}

/** Era 0: one seeded shuffle per tier and cycle (the original schedule, unchanged). */
function eraZero(n: number): CityChallenge[] {
  return DIFFICULTIES.map((d, tier) => {
    const pool = POOLS[0][tier];
    const index = n - 1;
    return shuffle(pool, `birdbrain/${d}/${Math.floor(index / pool.length)}`)[index % pool.length];
  });
}

// ---- Era 1 onward: built day by day and cached ----

const cityIndex = new Map(CITIES.map((c, i) => [c.id, i]));
const indexOf = (c: CityChallenge) => cityIndex.get(c.id)!;
const N_CITIES = CITIES.length + 1;

/** +1 or +3 quarter-turns per return, so consecutive visits always look different. */
const turnStep = (c: CityChallenge) => (hashSeed(`birdbrain/turn/${c.id}`) % 2 === 0 ? 1 : 3);

interface Tier {
  era: number;
  cycle: number;
  /** First day of the current cycle. */
  start: number;
  order: CityChallenge[];
}

const built: { cities: CityChallenge[]; headings: number[] }[] = [];
const lastSeen = new Map<string, number>();
const visits = new Map<string, number>();
const usedCities = new Set<number>();
const usedViews = new Set<number>();
let tiers: Tier[] | null = null;
let nextDay = ERA_STARTS[1] ?? Infinity;

function record(n: number, cities: CityChallenge[]): number[] {
  const headings = cities.map((c) => {
    const k = visits.get(c.id) ?? 0;
    visits.set(c.id, k + 1);
    lastSeen.set(c.id, n);
    return ((k * turnStep(c)) % 4) * 90;
  });
  usedCities.add(citiesKey(cities));
  usedViews.add(viewsKey(cities, headings));
  return headings;
}

function citiesKey(cs: CityChallenge[]): number {
  return (indexOf(cs[0]) * N_CITIES + indexOf(cs[1])) * N_CITIES + indexOf(cs[2]);
}

function viewsKey(cs: CityChallenge[], headings: number[]): number {
  return citiesKey(cs) * 64 + (headings[0] / 90) * 16 + (headings[1] / 90) * 4 + headings[2] / 90;
}

/** The heading a city would get if it appeared next. */
function nextHeading(c: CityChallenge): number {
  return (((visits.get(c.id) ?? 0) * turnStep(c)) % 4) * 90;
}

const gapOk = (c: CityChallenge, day: number) => {
  const last = lastSeen.get(c.id);
  return last === undefined || day - last >= MIN_GAP;
};

/** A fresh cycle for one tier: a seeded order, then early slots swapped so no city returns too soon. */
function startCycle(tier: number, era: number, cycle: number, start: number): Tier {
  const d = DIFFICULTIES[tier];
  const order = shuffle(POOLS[era][tier], `birdbrain/${d}/era${era}/${cycle}`);
  const rand = mulberry32(hashSeed(`birdbrain/${d}/era${era}/${cycle}/gap`));
  for (let j = 0; j < order.length && j < MIN_GAP; j++) {
    if (gapOk(order[j], start + j)) continue;
    const from = j + 1 + Math.floor(rand() * (order.length - j - 1));
    for (let step = 0; step < order.length - j - 1; step++) {
      const k = j + 1 + ((from - j - 1 + step) % (order.length - j - 1));
      if (gapOk(order[k], start + j) && gapOk(order[j], start + k)) {
        [order[j], order[k]] = [order[k], order[j]];
        break;
      }
    }
  }
  return { era, cycle, start, order };
}

function buildThrough(n: number) {
  if (n < nextDay) return;
  if (!tiers) {
    for (let d = 1; d < nextDay; d++) record(d, eraZero(d));
    tiers = DIFFICULTIES.map((_, t) => startCycle(t, 1, 0, nextDay));
  }
  for (; nextDay <= n; nextDay++) {
    const day = nextDay;
    const era = eraFor(day);
    tiers = tiers.map((t, i) => {
      if (t.era !== era) return startCycle(i, era, 0, day);
      if (day - t.start >= t.order.length) return startCycle(i, era, t.cycle + 1, day);
      return t;
    });
    const pos = tiers.map((t) => day - t.start);
    const pick = () => tiers!.map((t, i) => t.order[pos[i]]);
    let cities = pick();

    if (usedCities.has(citiesKey(cities))) {
      // Swap one city with a later slot in its own cycle: first look for three cities never
      // served together; failing that (centuries from now), at least three views never shown together.
      const tryFix = (accept: (cs: CityChallenge[]) => boolean) => {
        for (let r = 0; r < 3; r++) {
          const i = (day + r) % 3;
          const t = tiers![i];
          for (let k = pos[i] + 1; k < t.order.length; k++) {
            const a = t.order[pos[i]];
            const b = t.order[k];
            if (!gapOk(b, day)) continue;
            const trial = cities.map((c, j) => (j === i ? b : c));
            if (!accept(trial)) continue;
            t.order[pos[i]] = b;
            t.order[k] = a;
            return true;
          }
        }
        return false;
      };
      if (!tryFix((cs) => !usedCities.has(citiesKey(cs)))) {
        tryFix((cs) => !usedViews.has(viewsKey(cs, cs.map(nextHeading))));
      }
      cities = pick();
    }
    built.push({ cities, headings: record(day, cities) });
  }
}

function dayFor(n: number): { cities: CityChallenge[]; headings: number[] } {
  if (n < (ERA_STARTS[1] ?? Infinity)) return { cities: eraZero(n), headings: [0, 0, 0] };
  buildThrough(n);
  return built[n - ERA_STARTS[1]];
}

export function citiesForNumber(n: number): CityChallenge[] {
  return dayFor(n).cities;
}

/** Which compass direction faces up in each round's view (0 = north up, 90 = east up…). */
export function headingsForNumber(n: number): number[] {
  return dayFor(n).headings;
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
      ...(headingsForNumber(n)[index] ? { heading: headingsForNumber(n)[index] } : {}),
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
