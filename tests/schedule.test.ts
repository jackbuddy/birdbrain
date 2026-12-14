import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CITIES } from "@/server/data/cities";
import { ERA_STARTS, MIN_GAP, citiesForNumber, clueFor, headingsForNumber, isPlayable, publicChallenge } from "@/server/schedule";
import published from "./fixtures/schedule-1-15.json";
import { normalizeName } from "@/lib/normalize";
import { imagesFor } from "@/server/imagery";

describe("daily schedule", () => {
  it("is deterministic and ordered easy → medium → hard", () => {
    for (const n of [1, 12, 33, 200]) {
      const a = citiesForNumber(n).map((c) => c.id);
      const b = citiesForNumber(n).map((c) => c.id);
      expect(a).toEqual(b);
      expect(citiesForNumber(n).map((c) => c.difficulty)).toEqual(["easy", "medium", "hard"]);
    }
  });

  it("never changes any puzzle in the next 100 years (cities and turns)", () => {
    // One fingerprint per 100 days. Regenerate only for a deliberate change to days nobody has
    // played yet: UPDATE_SCHEDULE_SNAPSHOT=1 npx vitest run tests/schedule.test.ts
    const file = join(__dirname, "fixtures", "schedule-fingerprints.json");
    const blocks: string[] = [];
    for (let start = 1; start <= 365 * 100; start += 100) {
      const h = createHash("sha256");
      for (let n = start; n < start + 100; n++) h.update(`${citiesForNumber(n).map((c) => c.id).join(",")}/${headingsForNumber(n).join(",")};`);
      blocks.push(h.digest("hex").slice(0, 16));
    }
    if (process.env.UPDATE_SCHEDULE_SNAPSHOT) writeFileSync(file, JSON.stringify({ blockDays: 100, blocks }, null, 0) + "\n");
    const saved = JSON.parse(readFileSync(file, "utf8")) as { blocks: string[] };
    blocks.forEach((b, i) => {
      if (b !== saved.blocks[i]) expect.fail(`puzzles ${i * 100 + 1}–${i * 100 + 100} changed`);
    });
  });

  it("never changes a published puzzle", () => {
    for (const [n, ids] of Object.entries(published)) {
      expect(citiesForNumber(Number(n)).map((c) => c.id), `puzzle #${n}`).toEqual(ids);
    }
  });

  it("uses every city in a tier once before repeating it, from the latest era's start", () => {
    const start = ERA_STARTS.at(-1)!;
    const era = ERA_STARTS.length - 1;
    ["easy", "medium", "hard"].forEach((d, tier) => {
      const size = CITIES.filter((c) => c.difficulty === d && (c.era ?? 0) <= era).length;
      const seen = new Set<string>();
      for (let n = start; n < start + size; n++) seen.add(citiesForNumber(n)[tier].id);
      expect(seen.size).toBe(size);
    });
  });

  it(`never brings a city back within ${MIN_GAP} puzzles`, () => {
    ["easy", "medium", "hard"].forEach((d, tier) => {
      const last = new Map<string, number>();
      for (let n = 1; n <= 365 * 100; n++) {
        const id = citiesForNumber(n)[tier].id;
        const prev = last.get(id);
        if (prev !== undefined && n - prev < MIN_GAP) expect.fail(`${d} ${id} on #${prev} and #${n}`);
        last.set(id, n);
      }
    });
  });

  it("keeps every tier fair: each city once per pass through its pool", () => {
    const era = ERA_STARTS.length - 1;
    ["easy", "medium", "hard"].forEach((d, tier) => {
      const size = CITIES.filter((c) => c.difficulty === d && (c.era ?? 0) <= era).length;
      for (let cycle = 0; cycle < 200; cycle++) {
        const seen = new Set<string>();
        const from = ERA_STARTS[era] + cycle * size;
        for (let n = from; n < from + size; n++) seen.add(citiesForNumber(n)[tier].id);
        if (seen.size !== size) expect.fail(`${d} cycle ${cycle} has ${seen.size} of ${size} cities`);
      }
    });
  });

  it("never serves the same three cities twice in 500 years", () => {
    const seen = new Map<string, number>();
    for (let n = 1; n <= 365 * 500; n++) {
      const key = citiesForNumber(n).map((c) => c.id).join("|");
      const prev = seen.get(key);
      if (prev !== undefined) expect.fail(`#${n} repeats #${prev}: ${key}`);
      seen.set(key, n);
    }
  }, 60_000);

  it("never shows the same three views twice in 2,000 years", () => {
    const seen = new Set<string>();
    for (let n = 1; n <= 365 * 2000; n++) {
      const key = citiesForNumber(n).map((c) => c.id).join("|") + headingsForNumber(n).join(",");
      if (seen.has(key)) expect.fail(`#${n} looks like an earlier day: ${key}`);
      seen.add(key);
    }
  }, 120_000);

  it("turns a city's view a different way each time it comes back, north up the first time", () => {
    for (let n = 1; n < ERA_STARTS[1]; n++) expect(headingsForNumber(n)).toEqual([0, 0, 0]);
    const last = new Map<string, number>();
    for (let n = 1; n <= 365 * 20; n++) {
      citiesForNumber(n).forEach((c, t) => {
        const h = headingsForNumber(n)[t];
        expect([0, 90, 180, 270]).toContain(h);
        const prev = last.get(c.id);
        if (prev === undefined && h !== 0) expect.fail(`${c.id} first shown turned (#${n})`);
        if (prev === h) expect.fail(`${c.id} shown at ${h}° twice running (#${n})`);
        last.set(c.id, h);
      });
    }
  });

  it("puts the heading in the public payload only when the view is turned", () => {
    for (let n = 1; n <= 400; n++) {
      const rounds = publicChallenge(n).rounds;
      rounds.forEach((r, i) => expect(r.heading ?? 0).toBe(headingsForNumber(n)[i]));
    }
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
  it("has unique ids and enough cities in every tier", () => {
    expect(new Set(CITIES.map((c) => c.id)).size).toBe(CITIES.length);
    for (const d of ["easy", "medium", "hard"]) {
      expect(CITIES.filter((c) => c.difficulty === d).length).toBeGreaterThanOrEqual(20);
    }
  });

  it("gives every city a bigger clue that doesn't name it", () => {
    for (const c of CITIES) {
      const clue = clueFor(c).toLowerCase();
      expect(clue.length).toBeGreaterThan(8);
      expect(clue).not.toContain(c.name.toLowerCase());
    }
    expect(clueFor(CITIES.find((c) => c.country === "United States")!)).toBe("It's in the United States.");
  });

  it("has valid coordinates and widening zoom stages", () => {
    for (const c of CITIES) {
      const [lng, lat] = c.center;
      expect(Math.abs(lng)).toBeLessThanOrEqual(180);
      expect(Math.abs(lat)).toBeLessThanOrEqual(85);
      expect(c.zooms[0]).toBeGreaterThan(c.zooms[1]);
      expect(c.zooms[1]).toBeGreaterThan(c.zooms[2]);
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

  it("ships every city's stored images", () => {
    for (const c of CITIES) {
      const { images, thumb } = imagesFor(c);
      for (const url of [...images, thumb]) {
        const file = join(process.cwd(), "public", url);
        expect(existsSync(file), `${c.id}: missing ${url}`).toBe(true);
        expect(statSync(file).size, `${c.id}: empty ${url}`).toBeGreaterThan(2000);
      }
    }
  });

  it("never sends city names, and sends coordinates only for live imagery", () => {
    const challenge = publicChallenge(5);
    const json = JSON.stringify(challenge);
    citiesForNumber(5).forEach((c, i) => {
      expect(json).not.toContain(c.id);
      expect(json).not.toContain(c.name);
      const camera = challenge.rounds[i].camera;
      if (process.env.NEXT_PUBLIC_MAPTILER_KEY) {
        expect(camera?.center).toEqual(c.center);
        expect(camera!.zooms[0]).toBeGreaterThan(camera!.zooms[2]);
      } else {
        expect(camera).toBeUndefined();
        expect(json).not.toContain(String(c.center[0]));
      }
    });
  });
});
