"use client";

import { useSyncExternalStore } from "react";
import type { GameRecord } from "./progress";
import { STORAGE_BUDGET, compactSaved, expandSaved, type Saved } from "./compact";
import { todayNumber } from "./daily";

/**
 * Anonymous progress lives in localStorage. The first play of a puzzle is its
 * permanent record ("daily"); any later replay is kept apart ("replays") so it
 * can never overwrite a score or a streak.
 */

const KEY = "birdbrain:v1";

export interface SavedState {
  daily: Record<number, GameRecord>;
  replays: Record<number, GameRecord>;
  seenHelp: boolean;
}

const EMPTY: SavedState = { daily: {}, replays: {}, seenHelp: false };

let state: SavedState = EMPTY;
let loaded = false;
let available = true;
const listeners = new Set<() => void>();

function read(): SavedState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<Saved>;
    return expandSaved({
      daily: parsed.daily ?? {},
      replays: parsed.replays ?? {},
      seenHelp: parsed.seenHelp ?? false,
      packed: parsed.packed,
    });
  } catch {
    available = false;
    return EMPTY;
  }
}

function ensureLoaded() {
  if (!loaded && typeof window !== "undefined") {
    state = read();
    loaded = true;
    window.addEventListener("storage", (e) => {
      if (e.key === KEY) {
        state = read();
        listeners.forEach((l) => l());
      }
    });
  }
}

function write(next: SavedState) {
  // Years of daily play would outgrow the browser's storage: slim older games first.
  // What stays in memory matches what was stored.
  let stored = compactSaved(next, todayNumber());
  state = expandSaved(stored);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(stored));
    available = true;
  } catch {
    try {
      // Full anyway (other data on this site, a stingier browser): slim harder and retry.
      stored = compactSaved(stored, todayNumber(), STORAGE_BUDGET / 3);
      state = expandSaved(stored);
      window.localStorage.setItem(KEY, JSON.stringify(stored));
      available = true;
    } catch {
      // Private mode or still full: keep playing in memory and say so.
      available = false;
    }
  }
  listeners.forEach((l) => l());
}

export function updateSaved(fn: (s: SavedState) => SavedState) {
  ensureLoaded();
  write(fn(state));
}

export function saveGame(slot: "daily" | "replays", game: GameRecord) {
  updateSaved((s) => ({ ...s, [slot]: { ...s[slot], [game.number]: game } }));
}

function subscribe(listener: () => void) {
  ensureLoaded();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  ensureLoaded();
  return state;
}

/** Server render and first client render see EMPTY; `hydrated` says which. */
export function useSaved(): { saved: SavedState; hydrated: boolean; storageOk: boolean } {
  const saved = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return { saved, hydrated, storageOk: available };
}
