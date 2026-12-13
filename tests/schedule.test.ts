import { describe, expect, it } from "vitest";
import { CITIES } from "@/server/data/cities";
import { citiesForNumber, isPlayable, publicChallenge } from "@/server/schedule";
import { normalizeName } from "@/lib/normalize";

describe("daily schedule", () => {
  it("is deterministic and ordered easy → medium → hard", () => {
    for (const n of [1, 12, 33, 200]) {
      const a = citiesForNumber(n).map((c) => c.id);
      const b = citiesForNumber(n).map((c) => c.id);
      expect(a).toEqual(b);
      expect(citiesForNumber(n).map((c) => c.difficulty)).toEqual(["easy", "medium", "hard"]);
    }
  });

  it("uses every city once before repeating", () => {
    const seen = new Set<string>();
    for (let n = 1; n <= 32; n++) citiesForNumber(n).forEach((c) => seen.add(c.id));
    expect(seen.size).toBe(96);
  });

  it("never serves future puzzles", () => {
    const now = new Date("2026-12-12T20:00:00Z");
    expect(isPlayable(12, now)).toBe(true);
    expect(isPlayable(13, now)).toBe(false);
    expect(isPlayable(0, now)).toBe(false);
    expect(isPlayable(1.5, now)).toBe(false);
  });

  it("keeps answers out of the public payload", () => {
    const json = JSON.stringify(publicChallenge(12));
    for (const c of citiesForNumber(12)) {
      expect(json).not.toContain(c.name);
      expect(json).not.toContain(c.id);
      expect(json).not.toContain(c.insight);
    }
  });
});

describe("city bank", () => {
  it("has 32 cities per difficulty with unique ids", () => {
    expect(new Set(CITIES.map((c) => c.id)).size).toBe(CITIES.length);
    for (const d of ["easy", "medium", "hard"]) {
      expect(CITIES.filter((c) => c.difficulty === d)).toHaveLength(32);
    }
  });

  it("has valid coordinates and widening zoom stages", () => {
    for (const c of CITIES) {
      const [lng, lat] = c.center;
      expect(Math.abs(lng)).toBeLessThanOrEqual(180);
      expect(Math.abs(lat)).toBeLessThanOrEqual(85);
      expect(c.zooms[0]).toBeGreaterThan(c.zooms[1]);
      expect(c.zooms[1]).toBeGreaterThan(c.zooms[2]);
      expect(c.revealZoom).toBeLessThanOrEqual(c.zooms[2]);
      expect(c.insight.length).toBeGreaterThan(40);
    }
  });

  it("has no alias shared between two cities", () => {
    const owner = new Map<string, string>();
    for (const c of CITIES) {
      for (const label of new Set([c.name, ...c.aliases].map(normalizeName))) {
        expect(owner.get(label) ?? c.id, `${label} is claimed twice`).toBe(c.id);
        owner.set(label, c.id);
      }
    }
  });

  it("gives every city its own schedule slot", () => {
    const slots = CITIES.map((c) => c.slotId ?? c.id);
    expect(new Set(slots).size).toBe(CITIES.length);
    const ids = new Set(CITIES.map((c) => c.id));
    for (const c of CITIES) if (c.slotId) expect(ids.has(c.slotId)).toBe(false);
  });
});
