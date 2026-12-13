import { NextResponse, type NextRequest } from "next/server";
import { todayNumber } from "@/lib/daily";
import { isPlayable, publicChallenge } from "@/server/schedule";

/**
 * GET /api/challenge?n=12 → the public data for puzzle 12 (no answers).
 * Omitting n returns today's puzzle. Future puzzles are refused.
 */
export async function GET(request: NextRequest) {
  const now = new Date();
  const today = todayNumber(now);
  const param = request.nextUrl.searchParams.get("n");
  const n = param === null ? today : Number(param);

  if (!isPlayable(n, now)) {
    return NextResponse.json(
      { error: n > today ? "not_yet" : "not_found", today },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { challenge: publicChallenge(n), today },
    { headers: { "Cache-Control": "no-store" } },
  );
}
