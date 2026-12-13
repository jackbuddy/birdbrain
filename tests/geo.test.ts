import { describe, expect, it } from "vitest";
import { bearingDeg, compassPoint, distanceKm, proximity, roundDistanceKm } from "@/lib/geo";
import { GAZETTEER } from "@/server/data/gazetteer";
import { GAZETTEER_COORDS } from "@/server/data/coords";
import { CITIES } from "@/server/data/cities";
import { judgeGuess } from "@/server/judge";

const PARIS: [number, number] = [48.8566, 2.3522];
const LONDON: [number, number] = [51.5072, -0.1276];
const NEW_YORK: [number, number] = [40.7128, -74.006];
const LOS_ANGELES: [number, number] = [34.0522, -118.2437];
const SYDNEY: [number, number] = [-33.8688, 151.2093];

describe("geometry", () => {
  it("measures great-circle distances", () => {
    expect(distanceKm(LONDON, PARIS)).toBeCloseTo(344, -1);
    expect(distanceKm(NEW_YORK, LOS_ANGELES)).toBeCloseTo(3936, -1);
    expect(distanceKm(LONDON, SYDNEY)).toBeCloseTo(16994, -2);
    expect(distanceKm(PARIS, PARIS)).toBe(0);
  });

  it("gives the flat-map compass bearing", () => {
    expect(compassPoint(bearingDeg(LONDON, PARIS))).toBe("SE");
    expect(compassPoint(bearingDeg(PARIS, LONDON))).toBe("NW");
    expect(compassPoint(bearingDeg(LOS_ANGELES, NEW_YORK))).toBe("E");
    expect(compassPoint(bearingDeg([0, 0], [10, 0]))).toBe("N");
    expect(compassPoint(bearingDeg([0, 0], [0, -10]))).toBe("W");
    // The shorter way round the world, as on a flat map.
    expect(compassPoint(bearingDeg([35.68, 139.69], [21.31, -157.86]))).toBe("E");
    expect(compassPoint(bearingDeg(NEW_YORK, [35.68, 139.69]))).toBe("W");
  });

  it("snaps bearings to eight points, wrapping at north", () => {
    expect(compassPoint(0)).toBe("N");
    expect(compassPoint(22)).toBe("N");
    expect(compassPoint(23)).toBe("NE");
    expect(compassPoint(350)).toBe("N");
    expect(compassPoint(-90)).toBe("W");
  });

  it("rounds distances more coarsely the further away they are", () => {
    expect(roundDistanceKm(12)).toBe(0);
    expect(roundDistanceKm(64)).toBe(60);
    expect(roundDistanceKm(344)).toBe(350);
    expect(roundDistanceKm(1234)).toBe(1200);
    expect(roundDistanceKm(8123)).toBe(8000);
    expect(proximity(0)).toBe("nextdoor");
    expect(proximity(9000)).toBe("distant");
  });
});

describe("gazetteer coordinates", () => {
  it("has a location for every recognised city", () => {
    const missing = GAZETTEER.filter((c) => !GAZETTEER_COORDS.has(c.name)).map((c) => c.name);
    expect(missing).toEqual([]);
    for (const [lat, lng] of GAZETTEER_COORDS.values()) {
      expect(Math.abs(lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(lng)).toBeLessThanOrEqual(180);
    }
  });

  it("agrees with the challenge bank where they overlap", () => {
    const far: string[] = [];
    for (const c of CITIES) {
      const at = GAZETTEER_COORDS.get(c.name);
      if (at && distanceKm(at, [c.center[1], c.center[0]]) > 40) far.push(c.name);
    }
    expect(far).toEqual([]);
  });

  it("puts every city near another city in its country (catches swapped or mistyped coordinates)", () => {
    // Genuinely remote members of their country in this list.
    const remote = new Set(["Honolulu", "Anchorage", "Vladivostok", "Novosibirsk", "Yekaterinburg", "Darwin", "Perth", "Hobart", "Reykjavik", "Port Louis", "Male", "San Juan", "Gibraltar", "Harbin", "Medan", "Bali", "Surabaya", "Christchurch", "Kazan", "Sapporo", "Tijuana"]);
    const odd: string[] = [];
    for (const c of GAZETTEER) {
      if (remote.has(c.name)) continue;
      const peers = GAZETTEER.filter((o) => o.country === c.country && o.name !== c.name);
      if (!peers.length) continue;
      const nearest = Math.min(...peers.map((o) => distanceKm(GAZETTEER_COORDS.get(c.name)!, GAZETTEER_COORDS.get(o.name)!)));
      if (nearest > 1500) odd.push(`${c.name} (${Math.round(nearest)} km)`);
    }
    expect(odd).toEqual([]);
  });
});

describe("guess feedback", () => {
  const paris = CITIES.find((c) => c.name === "Paris")!;
  const sydney = CITIES.find((c) => c.name === "Sydney")!;

  it("tells a wrong guess how far and which way the answer is", () => {
    const v = judgeGuess(paris, "London");
    expect(v).toMatchObject({ kind: "wrong", name: "London", sameCountry: false, direction: "SE" });
    expect(v.kind === "wrong" && v.distanceKm).toBeGreaterThanOrEqual(300);
    expect(v.kind === "wrong" && v.distanceKm).toBeLessThanOrEqual(400);
  });

  it("says 'under 30 km' for a neighbour", () => {
    const sf = CITIES.find((c) => c.name === "San Francisco")!;
    expect(judgeGuess(sf, "Oakland")).toMatchObject({ kind: "wrong", distanceKm: 0 });
  });

  it("points across the world sensibly", () => {
    const v = judgeGuess(sydney, "Melbourne");
    expect(v).toMatchObject({ kind: "wrong", direction: "NE" });
  });

  it("gives every recognised wrong city a distance", () => {
    for (const c of [...GAZETTEER.slice(0, 60), ...CITIES.slice(0, 30)]) {
      if (c.name === paris.name) continue;
      const v = judgeGuess(paris, c.name);
      expect(v.kind).toBe("wrong");
      expect(v.kind === "wrong" && typeof v.distanceKm).toBe("number");
    }
  });
});
