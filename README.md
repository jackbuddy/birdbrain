# Birdbrain

A daily game of aerial observation. Every day there are three cities (easy, medium, hard), each seen straight down through real satellite imagery. A wrong guess pulls the camera back to show more of the city's setting. Name a city on the first view for 3 points, on the second for 2, on the third for 1. A perfect day is 9.

## Run it

```bash
npm install
npm run dev                  # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm test` | Unit tests (Vitest): dates and DST, matching, scoring and streaks, schedule, bank integrity |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |

## Imagery

**No API, no keys, nothing to expire.** Every city's three views are stored WebP images in `public/imagery/` (about 300 KB per city, ~30 MB in all), served as plain static files. The game makes no calls to any map or imagery service, so there is no quota to run out, no account to lapse and no key to leak.

The images were rendered ahead of time from **Copernicus Sentinel-2** satellite data (10 m resolution), which the EU publishes free, full and open: it may be stored, modified and redistributed, commercially or not, as long as it is credited. The credit "Contains modified Copernicus Sentinel data 2022–2026" is shown on the map and on the results screen. Each image is a per-pixel median of several clear scenes (2022–2026) with clouds and shadows masked out, so views are cloud-free and natural-looking. Open sea beyond the satellite's coastal swath is filled with the surrounding water colour.

Image URLs use a hash of the city id (`/imagery/<key>/v1.webp`), and the client never receives coordinates, so neither the URLs nor the API response name the answer.

### Re-rendering or adding cities

Only needed if you change the bank. Requires Python 3.10+ and network access to AWS Open Data (no account):

```bash
python3 -m venv .venv && .venv/bin/pip install -r scripts/imagery/requirements.txt
node scripts/imagery/export-cities.mjs                  # cities.ts → scripts/imagery/cities.json
.venv/bin/python scripts/imagery/render.py              # renders any city not yet rendered
.venv/bin/python scripts/imagery/render.py --force paris-fr,lima-pe   # redo specific cities
```

It reads only the small parts of each scene it needs (cloud-optimised GeoTIFFs), takes about a minute per city, and writes `scripts/imagery/meta/<id>.json` listing the scenes used. `npm test` fails if any city is missing an image.

## How it works

```
src/
  app/                 routes: / (today), /play/[n] (archive), /archive, /api/*
  app/api/challenge    GET  ?n= → public round data (image URLs + scales, no answers)
  app/api/guess        POST → stateless judge; answers only come back once a round ends
  server/data/cities.ts   the curated bank: 97 cities, 20 easy / 32 medium / 45 hard (server-only)
  server/data/gazetteer.ts world cities and countries, used to recognise guesses
  server/schedule.ts   deterministic date → three cities
  server/imagery.ts    city → stored image URLs
public/imagery/        the stored satellite images
scripts/imagery/       the script that rendered them from Sentinel-2 data
  server/judge.ts      answer matching (aliases, accents, typos, countries)
  lib/daily.ts         America/Los_Angeles calendar, DST-safe reset times
  lib/progress.ts      pure game model: scoring, streaks, share text
  lib/storage.ts       localStorage persistence (first play vs. replays)
  components/          AerialMap, RoundPanel, RoundTrack, Completion, Archive, …
```

- **Daily schedule.** Puzzle No. 1 is 2026-12-01. Days roll over at midnight in `America/Los_Angeles`. The schedule never ends: each difficulty pool is reshuffled with a seeded PRNG every time it runs through (every 20 days for easy, 32 for medium, 45 for hard), so a date always gives the same three cities in the same order. Pools are ordered by each city's `slotId` (defaults to its `id`), so **replacing** a city without changing past days means giving the newcomer the old city's id as its `slotId` (Johannesburg does this for Lagos). **Adding or removing** a city changes the shuffle and reorders past puzzles; to grow the bank, pin the published days first (for example, freeze `citiesForNumber` output for numbers up to today).
- **Answer checking.** Matching is case-, accent- and punctuation-insensitive, expands abbreviations (`St.` → saint, `D.C.` → dc) and forgives small typos, but only when the nearest match is the answer and not another known city. A known wrong city costs a view and reports "right country" when it is. An unrecognised word or a country name costs nothing. Duplicate guesses are refused.
- **Integrity.** Names, aliases, insights and coordinates never reach the client before a round ends; the client only gets hashed image URLs. Validation happens on the server. It's a casual game, though: someone could still run a reverse image search.
- **Progress.** Kept in `localStorage`, with no accounts. The first play of any puzzle is its permanent record. Replays are stored separately and never change a score or a streak. A streak counts consecutive puzzles completed on their own day.
- **Hints.** After the first miss, the server returns the city's continent. After the second miss it also sends a bigger clue, which the player opens with a button if they want it. The clue defaults to the country; cities where the country gives the answer away (Singapore, Monaco, Doha…) set their own `clue` instead.
- **Tiers.** Easy is only the instantly famous: Paris, New York, Los Angeles, Barcelona, Venice, Rio and the like. Medium is well-known cities with a twist; hard is the rest.

## Brand

The mascot is a round, slightly baffled pigeon, drawn by hand as SVG in `src/components/Pigeon.tsx` (moods: idle, happy, wow, dizzy). It appears in the header, the favicon (`src/app/icon.svg`), the loading and error states, the results verdict, the help dialog and the 404 page. Colour accents beyond the paper, ink and cobalt base: `--cornflower` (sky, hints, the day's route) and `--purple` (pigeon neck, clues, streak), both defined in `globals.css`.

## Curating cities

Each entry in `src/server/data/cities.ts` has a stable `id`, a name, country, continent, aliases, difficulty, centre, three zoom levels (the scale each stored image was rendered at, for a 640 px viewport), a short `feature` label and a factual `insight`. Every city's three rendered views were reviewed for sharpness, cloud and new context at each stage. After changing a city's centre or zooms, re-render its images. `npm test` checks the bank's structure, including that no two cities share an alias.

## Deploying

The app is a standard Next.js app and deploys to Vercel (or any Node host) as-is, with no environment variables. Once deployed it has no outside dependencies: the images ship with the site.
