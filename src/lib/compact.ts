import type { GameRecord, RoundProgress } from "./progress";
import { completedOnTime } from "./progress";
import { dateForNumber } from "./daily";

/**
 * Saved progress grows by about 2 KB a day. Browsers give a site about 5 MB (often counted
 * as UTF-16, so about 2.5 million characters), which a daily player would fill in a few years.
 * When the saved state passes the budget, older games are slimmed in steps, keeping what scores,
 * streaks, the archive and the results list need, so a player can keep playing for decades:
 *  1. replays older than a month are dropped;
 *  2. games older than 60 days lose the long reveal texts and clues;
 *  3. games older than a year are packed into one short line each (see pack()).
 */

export interface Saved {
  daily: Record<number, GameRecord>;
  replays: Record<number, GameRecord>;
  seenHelp: boolean;
  /** Old daily games, one short line each: "<on time 1|0>:<round codes>:<city names>". */
  packed?: Record<number, string>;
}

export const STORAGE_BUDGET = 1_500_000;

function trimRound(r: RoundProgress): RoundProgress {
  const out: RoundProgress = { ...r };
  delete out.clue;
  delete out.hint;
  if (out.reveal) out.reveal = { ...out.reveal, feature: "", insight: "" };
  return out;
}

/** s2 = solved on the second view, m3 = missed after three, p1 = in progress after one guess. */
export function pack(g: GameRecord): string {
  const codes = g.rounds.map((r) => (r.status === "solved" ? "s" : r.status === "missed" ? "m" : "p") + r.guesses.length);
  const names = g.rounds.map((r) => (r.reveal?.name ?? "").replace(/[;:]/g, " "));
  return `${completedOnTime(g) ? 1 : 0}:${codes.join(".")}:${names.join(";")}`;
}

export function unpack(n: number, line: string): GameRecord {
  const [onTime, codes, names] = line.split(":");
  const nameList = (names ?? "").split(";");
  const rounds: RoundProgress[] = (codes ?? "").split(".").map((code, i) => {
    const status = code[0] === "s" ? "solved" : code[0] === "m" ? "missed" : "playing";
    const count = Number(code.slice(1)) || 0;
    const guesses = Array.from({ length: count }, (_, k) => ({
      label: "—",
      kind: status === "solved" && k === count - 1 ? ("correct" as const) : ("wrong" as const),
    }));
    const name = nameList[i];
    return { status, guesses, ...(name ? { reveal: { id: "", name, country: "", feature: "", insight: "" } } : {}) };
  });
  const done = rounds.every((r) => r.status !== "playing");
  return { number: n, rounds, ...(done ? { completedOn: onTime === "1" ? dateForNumber(n) : "later" } : {}) };
}

const size = (s: Saved) => JSON.stringify(s).length;

export function compactSaved(s: Saved, today: number, budget = STORAGE_BUDGET): Saved {
  if (size(s) <= budget) return s;
  const steps: ((x: Saved) => Saved)[] = [
    (x) => ({ ...x, replays: Object.fromEntries(Object.entries(x.replays).filter(([, g]) => g.number >= today - 30)) }),
    (x) => {
      const daily: Record<number, GameRecord> = {};
      for (const [k, g] of Object.entries(x.daily)) daily[Number(k)] = g.number < today - 60 ? { ...g, rounds: g.rounds.map(trimRound) } : g;
      return { ...x, daily };
    },
    (x) => packOlder(x, today - 365),
    (x) => packOlder({ ...x, replays: {} }, today - 30),
  ];
  let out = s;
  for (const step of steps) {
    out = step(out);
    if (size(out) <= budget) break;
  }
  return out;
}

function packOlder(x: Saved, before: number): Saved {
  const daily: Record<number, GameRecord> = {};
  const packed: Record<number, string> = { ...x.packed };
  for (const [k, g] of Object.entries(x.daily)) {
    if (g.number < before) packed[Number(k)] = pack(g);
    else daily[Number(k)] = g;
  }
  return { ...x, daily, packed };
}

/** Packed games back into ordinary records, for the rest of the app. */
export function expandSaved(s: Saved): Saved {
  if (!s.packed) return s;
  const daily: Record<number, GameRecord> = {};
  for (const [k, line] of Object.entries(s.packed)) daily[Number(k)] = unpack(Number(k), line);
  return { daily: { ...daily, ...s.daily }, replays: s.replays, seenHelp: s.seenHelp };
}
