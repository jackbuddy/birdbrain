import "server-only";
import { createHash } from "node:crypto";
import type { CityChallenge } from "@/lib/types";
import { metersAcross, BASE_VIEWPORT } from "@/lib/geo";
import { LIVE_ZOOM_OFFSET, MAPTILER_KEY } from "@/lib/imagery";

/**
 * Stored imagery lives in public/imagery/<key>/ as v1.webp, v2.webp, v3.webp and thumb.webp.
 * The folder key is derived from the city id so image URLs don't name the answer.
 * scripts/imagery/render.py uses the same derivation; keep the two in step.
 */
export function imageKey(id: string): string {
  return createHash("sha256").update(`birdbrain-imagery:${id}`).digest("hex").slice(0, 16);
}

export function imagesFor(c: CityChallenge) {
  const base = `/imagery/${imageKey(c.id)}`;
  return {
    images: [`${base}/v1.webp`, `${base}/v2.webp`, `${base}/v3.webp`] as [string, string, string],
    thumb: `${base}/thumb.webp`,
    widths: c.zooms.map((z) => Math.round(metersAcross(c.center[1], z, BASE_VIEWPORT))) as [number, number, number],
    // Live imagery is loaded by the browser straight from MapTiler, so it needs the centre.
    ...(MAPTILER_KEY
      ? {
          camera: {
            center: c.center,
            zooms: c.zooms.map((z) => Math.round((z + LIVE_ZOOM_OFFSET) * 100) / 100) as [number, number, number],
          },
        }
      : {}),
  };
}
