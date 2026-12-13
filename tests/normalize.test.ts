import { describe, expect, it } from "vitest";
import { editDistance, normalizeName } from "@/lib/normalize";

describe("normalizeName", () => {
  it("folds case, accents and punctuation", () => {
    expect(normalizeName("  São Paulo ")).toBe("sao paulo");
    expect(normalizeName("Zürich")).toBe("zurich");
    expect(normalizeName("Kraków")).toBe("krakow");
    expect(normalizeName("Xi'an")).toBe("xian");
    expect(normalizeName("Port-au-Prince")).toBe("port au prince");
  });

  it("collapses DC variants", () => {
    for (const v of ["Washington, D.C.", "Washington DC", "Washington D.C.", "washington d. c.", "WASHINGTON DC"]) {
      expect(normalizeName(v)).toBe("washington dc");
    }
  });

  it("expands saint abbreviations and drops a leading 'the'", () => {
    expect(normalizeName("St. Petersburg")).toBe("saint petersburg");
    expect(normalizeName("St Petersburg")).toBe("saint petersburg");
    expect(normalizeName("The Hague")).toBe("hague");
  });
});

describe("editDistance", () => {
  it("counts transpositions as one edit", () => {
    expect(editDistance("amsterdam", "amstredam")).toBe(1);
    expect(editDistance("paris", "pairs")).toBe(1);
    expect(editDistance("lima", "rome")).toBe(3);
  });
});
