/**
 * Canonical form for comparing place names: case, accents, punctuation and
 * common abbreviations are folded away. "Washington, D.C." → "washington dc",
 * "St. Petersburg" → "saint petersburg", "São Paulo" → "sao paulo".
 */
export function normalizeName(input: string): string {
  let s = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/æ/g, "ae")
    .replace(/ø/g, "o")
    .replace(/ł/g, "l")
    .replace(/đ/g, "d")
    .replace(/ı/g, "i")
    .replace(/&/g, " and ")
    .replace(/['’`]/g, "")
    // "d.c." / "d. c." → "dc": collapse dotted initials before stripping punctuation.
    .replace(/\b([a-z])\.\s?(?=[a-z]\.)/g, "$1")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  s = s
    .replace(/^the /, "")
    .replace(/\bst\b/g, "saint")
    .replace(/\bste\b/g, "sainte")
    .replace(/\bft\b/g, "fort")
    .replace(/\bmt\b/g, "mount")
    .replace(/\s+/g, " ")
    .trim();

  return s;
}

/** Optimal-string-alignment distance (Levenshtein + adjacent transpositions). */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  const n = a.length;
  const m = b.length;
  if (!n) return m;
  if (!m) return n;
  const d: number[][] = Array.from({ length: n + 1 }, (_, i) => {
    const row = new Array<number>(m + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[n][m];
}

/** How many typos we forgive for a name of this length. */
export function typoAllowance(normalized: string): number {
  const len = normalized.replace(/ /g, "").length;
  if (len <= 4) return 0;
  if (len <= 8) return 1;
  return 2;
}
