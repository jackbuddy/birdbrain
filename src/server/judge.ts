import "server-only";
import type { CityChallenge } from "@/lib/types";
import { editDistance, normalizeName, typoAllowance } from "@/lib/normalize";
import { bearingDeg, compassPoint, distanceKm, roundDistanceKm, type Compass } from "@/lib/geo";
import { GAZETTEER_COORDS } from "./data/coords";
import { COUNTRIES, GAZETTEER } from "./data/gazetteer";
import { CITIES } from "./data/cities";

export type Verdict =
  | { kind: "empty" }
  | { kind: "correct" }
  | { kind: "wrong"; name: string; sameCountry: boolean; distanceKm?: number; direction?: Compass; at?: [number, number] }
  | { kind: "country"; name: string }
  | { kind: "unknown" };

const COUNTRY_SYNONYMS: Record<string, string> = {
  czechia: "czech republic",
  usa: "united states",
  us: "united states",
  "united states of america": "united states",
  america: "united states",
  uk: "united kingdom",
  "great britain": "united kingdom",
  england: "united kingdom",
  scotland: "united kingdom",
  wales: "united kingdom",
  holland: "netherlands",
  turkiye: "turkey",
  uae: "united arab emirates",
  "cote divoire": "ivory coast",
};

function canonicalCountry(country: string): string {
  const n = normalizeName(country);
  return COUNTRY_SYNONYMS[n] ?? n;
}

interface KnownCity {
  name: string;
  country: string;
  /** [lat, lng] */
  at?: [number, number];
}

/** Every recognised spelling → the city it names. Challenge cities win collisions. */
const KNOWN = new Map<string, KnownCity>();
for (const c of GAZETTEER) {
  const at = GAZETTEER_COORDS.get(c.name);
  for (const label of [c.name, ...c.aliases]) KNOWN.set(normalizeName(label), { name: c.name, country: c.country, at });
}
for (const c of CITIES) {
  const at: [number, number] = [c.center[1], c.center[0]];
  for (const label of [c.name, ...c.aliases]) KNOWN.set(normalizeName(label), { name: c.name, country: c.country, at });
}
const KNOWN_KEYS = [...KNOWN.keys()];

const COUNTRY_NAMES = new Map<string, string>();
for (const c of COUNTRIES) COUNTRY_NAMES.set(normalizeName(c), c);

function targetLabels(target: CityChallenge): string[] {
  return [target.name, ...target.aliases].map(normalizeName);
}

/** Variants of a guess worth trying: as typed, without a trailing "city". */
function candidates(n: string): string[] {
  const out = [n];
  if (n.endsWith(" city")) out.push(n.slice(0, -5));
  return out;
}

function wrong(city: KnownCity, target: CityChallenge): Verdict {
  const verdict: Verdict = {
    kind: "wrong",
    name: city.name,
    sameCountry: canonicalCountry(city.country) === canonicalCountry(target.country),
  };
  if (city.at) {
    // From the guess toward the answer, rounded so it steers without pinpointing.
    const answer: [number, number] = [target.center[1], target.center[0]];
    verdict.distanceKm = roundDistanceKm(distanceKm(city.at, answer));
    verdict.direction = compassPoint(bearingDeg(city.at, answer));
    // The guessed city's own position (never the answer's), for the results map.
    verdict.at = [Math.round(city.at[0] * 10) / 10, Math.round(city.at[1] * 10) / 10];
  }
  return verdict;
}

/** Coordinates the judge knows for a city name, for tests. */
export function knownCityLocation(name: string): [number, number] | undefined {
  return KNOWN.get(normalizeName(name))?.at;
}

export function judgeGuess(target: CityChallenge, rawGuess: string): Verdict {
  const guess = normalizeName(rawGuess);
  if (!guess) return { kind: "empty" };

  const labels = targetLabels(target);
  const tries = candidates(guess);

  // 1. Exact: the answer, then any known city, then a country.
  if (tries.some((t) => labels.includes(t))) return { kind: "correct" };
  for (const t of tries) {
    const city = KNOWN.get(t);
    if (city) return city.name === target.name ? { kind: "correct" } : wrong(city, target);
  }
  for (const t of tries) {
    const country = COUNTRY_NAMES.get(t);
    if (country) return { kind: "country", name: country };
  }

  // 2. Forgive small typos, but only toward an unambiguous nearest match.
  const allowance = typoAllowance(guess);
  if (allowance === 0) return { kind: "unknown" };

  const targetDistance = Math.min(...labels.map((l) => editDistance(guess, l)));
  let bestOther: { key: string; d: number } | null = null;
  for (const key of KNOWN_KEYS) {
    if (Math.abs(key.length - guess.length) > allowance) continue;
    const city = KNOWN.get(key)!;
    if (city.name === target.name) continue;
    const d = editDistance(guess, key);
    if (d <= allowance && (!bestOther || d < bestOther.d)) bestOther = { key, d };
  }

  if (targetDistance <= allowance && (!bestOther || targetDistance <= bestOther.d)) {
    return { kind: "correct" };
  }
  if (bestOther) return wrong(KNOWN.get(bestOther.key)!, target);
  return { kind: "unknown" };
}
