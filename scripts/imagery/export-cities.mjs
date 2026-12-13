// Writes the city list (ids, centres, zooms) as JSON for render.py.
// Run from the repo root: node scripts/imagery/export-cities.mjs
import { copyFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// cities.ts only has a type import, so Node can load a copy of it directly.
const tmp = join(mkdtempSync(join(tmpdir(), "birdbrain-")), "cities.ts");
copyFileSync("src/server/data/cities.ts", tmp);
const { CITIES } = await import(tmp);
const out = CITIES.map(({ id, name, center, zooms }) => ({ id, name, center, zooms }));
writeFileSync("scripts/imagery/cities.json", JSON.stringify(out, null, 1) + "\n");
console.log(`wrote ${out.length} cities to scripts/imagery/cities.json`);
