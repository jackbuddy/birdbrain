import { track } from "@vercel/analytics";

/**
 * Custom Vercel Web Analytics events. They never include a city name or anything that
 * identifies the player. Vercel only stores custom events on Pro and Enterprise plans;
 * on Hobby these calls are accepted and ignored, so they are safe to leave in.
 */
type Events = {
  game_started: { archive: boolean; replay: boolean };
  round_finished: { tier: string; points: number; replay: boolean };
  day_finished: { score: number; archive: boolean; replay: boolean };
  unknown_guess: { text: string };
  share: { method: "share" | "copy" };
};

export function event<K extends keyof Events>(name: K, props: Events[K]) {
  try {
    track(name, props);
  } catch {
    // Analytics must never break the game.
  }
}

/** An unrecognised guess, trimmed to something that can only be a place name attempt. */
export function guessSample(raw: string): string {
  return raw.toLowerCase().replace(/[^\p{L} .'-]/gu, "").slice(0, 40);
}
