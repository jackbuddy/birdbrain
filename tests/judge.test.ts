import { describe, expect, it } from "vitest";
import type { CityChallenge } from "@/lib/types";
import { judgeGuess } from "@/server/judge";

const dc: CityChallenge = {
  id: "washington-dc-us",
  name: "Washington, D.C.",
  country: "United States",
  continent: "North America",
  aliases: ["Washington DC", "Washington", "DC", "District of Columbia"],
  difficulty: "easy",
  center: [-77.0365, 38.8977],
  zooms: [14.5, 13, 11.5],
  insight: "",
  feature: "",
};

const amsterdam: CityChallenge = {
  ...dc,
  id: "amsterdam-nl",
  name: "Amsterdam",
  country: "Netherlands",
  continent: "Europe",
  aliases: [],
  center: [4.887, 52.369],
};

describe("judgeGuess", () => {
  it("accepts aliases and punctuation variants", () => {
    for (const g of ["Washington, D.C.", "washington dc", "Washington D.C.", "DC", "district of columbia"]) {
      expect(judgeGuess(dc, g).kind).toBe("correct");
    }
  });

  it("forgives a small typo toward the answer", () => {
    expect(judgeGuess(amsterdam, "Amstredam").kind).toBe("correct");
    expect(judgeGuess(amsterdam, "amsterdm").kind).toBe("correct");
  });

  it("recognises a known wrong city and its country", () => {
    expect(judgeGuess(amsterdam, "Copenhagen")).toEqual({ kind: "wrong", name: "Copenhagen", sameCountry: false, distanceKm: 600, direction: "SW", at: [55.7, 12.6] });
    expect(judgeGuess(amsterdam, "rotterdam")).toMatchObject({ kind: "wrong", name: "Rotterdam", sameCountry: true, distanceKm: 60, direction: "NE" });
    expect(judgeGuess(amsterdam, "Den Haag")).toMatchObject({ kind: "wrong", name: "The Hague" });
  });

  it("does not let a typo of another city count as correct", () => {
    expect(judgeGuess(amsterdam, "Rotterdm")).toMatchObject({ kind: "wrong", name: "Rotterdam" });
  });

  it("flags countries and unknown words without judging them", () => {
    expect(judgeGuess(amsterdam, "Netherlands")).toEqual({ kind: "country", name: "Netherlands" });
    expect(judgeGuess(amsterdam, "Holland")).toEqual({ kind: "country", name: "Holland" });
    expect(judgeGuess(amsterdam, "xyzzy")).toEqual({ kind: "unknown" });
    expect(judgeGuess(amsterdam, "   ")).toEqual({ kind: "empty" });
  });

  it("accepts a trailing 'city'", () => {
    expect(judgeGuess(amsterdam, "Amsterdam City").kind).toBe("correct");
  });
});
