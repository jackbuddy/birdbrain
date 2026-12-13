import { NextResponse, type NextRequest } from "next/server";
import { judgeGuess } from "@/server/judge";
import { citiesForNumber, clueFor, isPlayable, revealFor } from "@/server/schedule";
import type { GuessResponse } from "@/lib/api";

const MAX_GUESS_LENGTH = 80;

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * POST /api/guess { n, round, attempt, guess?, pass? }
 * Stateless judge: answers stay on the server and are only returned once a
 * round is over (correct, or the final view was missed).
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return bad("invalid_json");
  }
  const { n, round, attempt, guess, pass } = (body ?? {}) as Record<string, unknown>;

  if (typeof n !== "number" || !isPlayable(n)) return bad("not_playable", 404);
  if (typeof round !== "number" || ![0, 1, 2].includes(round)) return bad("invalid_round");
  if (typeof attempt !== "number" || ![1, 2, 3].includes(attempt)) return bad("invalid_attempt");
  if (pass !== true && (typeof guess !== "string" || guess.length > MAX_GUESS_LENGTH)) {
    return bad("invalid_guess");
  }

  const target = citiesForNumber(n)[round];
  const verdict = pass === true ? ({ kind: "pass" } as const) : judgeGuess(target, guess as string);

  const response: GuessResponse = { verdict };
  const missed = verdict.kind === "wrong" || verdict.kind === "pass";

  if (verdict.kind === "correct" || (missed && attempt === 3)) {
    response.reveal = revealFor(target);
  } else if (missed && attempt === 1) {
    response.hint = target.continent;
  } else if (missed && attempt === 2) {
    response.hint = target.continent;
    response.clue = clueFor(target);
  }

  return NextResponse.json(response, { headers: { "Cache-Control": "no-store" } });
}
