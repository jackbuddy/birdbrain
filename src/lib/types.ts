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
  /**
   * Schedule era the city joined in (index into ERA_STARTS in schedule.ts; default 0).
   * New cities get a new era that starts on a future puzzle, so past puzzles never change.
   */
  era?: number;
  /** Canonical display name, e.g. "Amsterdam". */
  name: string;
  country: string;
  continent: Continent;
  /** Accepted alternative names (the canonical name is always accepted). */
  aliases: string[];
  difficulty: Difficulty;
  /** Image center as [longitude, latitude]. All three views share this center. */
  center: [number, number];
  /**
   * Web Mercator zoom (512 px tile scale, 640 px viewport) each stored view was rendered at,
   * tightest first. Re-render the images (scripts/imagery) after changing these or `center`.
   */
  zooms: [number, number, number];
  /** 1–2 sentence explanation of what the aerial view shows. Grounded in real geography. */
  insight: string;
  /**
   * The optional bigger clue offered on the last view. Defaults to the country; set this
   * where naming the country would give the city away (city-states, "Tunis, Tunisia").
   */
  clue?: string;
  /** Short label for the feature the player was looking at, e.g. "Grachtengordel canal ring". */
  feature: string;
}

/** What the client is allowed to know about a round before it is answered. */
/** Where to point the live MapTiler camera. Only sent when live imagery is configured. */
export interface LiveCamera {
  center: [number, number];
  /** Zooms for a 640px-wide viewport, tightest first. */
  zooms: [number, number, number];
}

export interface PublicRound {
  index: number;
  difficulty: Difficulty;
  /** URLs of the three stored views, tightest first. The URLs don't reveal the city. */
  images: [string, string, string];
  /** Small picture for the results screen. */
  thumb: string;
  /** Ground distance across each view, in metres. */
  widths: [number, number, number];
  camera?: LiveCamera;
  /** Compass direction at the top of the view, in degrees (90 = east up). Absent means north up. */
  heading?: number;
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
  /** [lat, lng] to 0.1°, for the results map. Sent only once the round is over. */
  at?: [number, number];
}
