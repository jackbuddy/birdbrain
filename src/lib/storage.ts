"use client";

import { useSyncExternalStore } from "react";
import type { GameRecord } from "./progress";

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
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    return {
      daily: parsed.daily ?? {},
      replays: parsed.replays ?? {},
      seenHelp: parsed.seenHelp ?? false,
    };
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
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
    available = true;
  } catch {
    // Private mode or full storage: keep playing in memory and say so.
    available = false;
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
