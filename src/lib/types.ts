export type Difficulty = "easy" | "medium" | "hard";

export type Continent =
  | "Africa"
  | "Asia"
  | "Europe"
  | "North America"
  | "South America"
  | "Oceania";

/** A curated city challenge. Server-only: never import this shape's data into client code. */
export interface CityChallenge {
  /** Stable identifier, e.g. "amsterdam-nl". Never changes once published. */
  id: string;
  /**
   * Schedule position (defaults to id). When a city replaces another, set this to the
   * old city's id so every other day of the schedule keeps its cities.
   */
  slotId?: string;
  /** Canonical display name, e.g. "Amsterdam". */
  name: string;
  country: string;
  continent: Continent;
  /** Accepted alternative names (the canonical name is always accepted). */
  aliases: string[];
  difficulty: Difficulty;
  /** Map center as [longitude, latitude]. Every zoom stage keeps this center. */
  center: [number, number];
  /**
   * Web Mercator zoom levels (512 px tile scale) for the three guessing views, tightest first,
   * calibrated for a 640 × 640 CSS-pixel viewport.
   */
  zooms: [number, number, number];
  /** Zoom used for the post-answer reveal (usually ≤ zooms[2]). */
  revealZoom: number;
  /** 1–2 sentence explanation of what the aerial view shows. Grounded in real geography. */
  insight: string;
  /** Short label for the feature the player was looking at, e.g. "Grachtengordel canal ring". */
  feature: string;
}

/** What the client is allowed to know about a round before it is answered. */
export interface PublicRound {
  index: number;
  difficulty: Difficulty;
  center: [number, number];
  zooms: [number, number, number];
  revealZoom: number;
}

export interface PublicChallenge {
  number: number;
  date: string; // YYYY-MM-DD in America/Los_Angeles
  rounds: PublicRound[];
}

export interface Reveal {
  id: string;
  name: string;
  country: string;
  feature: string;
  insight: string;
}
