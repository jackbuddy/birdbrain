import type { Continent, PublicChallenge, Reveal } from "./types";
import type { Compass } from "./geo";

export type GuessVerdict =
  | { kind: "empty" }
  | { kind: "correct" }
  | { kind: "pass" }
  /** distanceKm is rounded (0 = under 30 km); direction points from the guess toward the answer. */
  | { kind: "wrong"; name: string; sameCountry: boolean; distanceKm?: number; direction?: Compass; at?: [number, number] }
  | { kind: "country"; name: string }
  | { kind: "unknown" };

export interface GuessResponse {
  verdict: GuessVerdict;
  /** After the first miss: the rough area (continent). */
  hint?: Continent;
  /** After the second miss: a bigger clue the player may choose to open. */
  clue?: string;
  reveal?: Reveal;
}

export class ApiError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store", ...init });
  } catch {
    throw new ApiError("network", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? "server", res.status);
  return data as T;
}

export function fetchChallenge(n?: number) {
  const query = n === undefined ? "" : `?n=${n}`;
  return request<{ challenge: PublicChallenge; today: number }>(`/api/challenge${query}`);
}

export function submitGuess(body: {
  n: number;
  round: number;
  attempt: number;
  guess?: string;
  pass?: boolean;
}) {
  return request<GuessResponse>("/api/guess", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
