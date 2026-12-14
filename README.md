# Birdbrain

A daily game of aerial observation. Every day there are three cities (easy, medium, hard), each seen straight down through real satellite imagery. A wrong guess pulls the camera back to show more of the city's setting. Name a city on the first view for 3 points, on the second for 2, on the third for 1. A perfect day is 9.

More background: [how it was built](docs/process.md), [imagery and licensing](docs/imagery.md), [deploying](docs/deploying.md).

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

Two layers, so the game is sharp when it can be and never broken when it can't:

1. **Live: MapTiler Satellite** (sub-metre in most cities, so rooftops, trees and cars show). Loaded by the browser straight from MapTiler with the MapTiler SDK, using an imagery-only style. Each page load is one MapTiler map session; the free plan includes 5,000 a month and is for non-commercial use. MapTiler's terms forbid storing, proxying or screenshotting their imagery, so it is never cached on our side. Set `NEXT_PUBLIC_MAPTILER_KEY` to turn it on, and restrict the key to your domains in MapTiler Cloud. Because the browser loads the tiles itself, the client receives each city's centre; a determined player could read it from the network tab.
2. **Fallback: stored Copernicus Sentinel-2 images** in `public/imagery/` (10 m resolution, so blurrier). Used when there's no key, or when MapTiler refuses the key, runs out of quota, is down or doesn't show the first view within 9 seconds. Once that happens, the tab stays on stored imagery for the rest of the visit. Results-screen thumbnails always come from these.

The live map library starts downloading alongside the puzzle, and the first view is shown as soon as its tiles arrive (the widest view is fetched first so pull-backs never show blank edges).

Sentinel-2 data is free, full and open: it may be stored, modified and redistributed as long as it is credited. The credit "Contains modified Copernicus Sentinel data 2022–2026" shows on the stored map and the results screen; MapTiler's attribution and logo show on the live map. Each stored image is a per-pixel median of several clear scenes (2022–2026) with clouds and shadows masked out, taken from one season where possible and colour-matched so tile edges don't show. Stored image URLs use a hash of the city id (`/imagery/<key>/v1.webp`). The live views are 1.7 zoom levels tighter than the stored ones (`LIVE_ZOOM_OFFSET`).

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
  server/data/cities.ts   the curated bank: 192 cities, 63 easy / 64 medium / 65 hard (server-only)
  server/data/gazetteer.ts world cities and countries, used to recognise guesses
  server/data/coords.ts    approximate coordinates for every gazetteer city, for distance feedback
  server/schedule.ts   deterministic date → three cities
  server/imagery.ts    city → stored image URLs (+ live camera when MapTiler is on)
  server/judge.ts      answer matching (aliases, accents, typos, countries)
  lib/daily.ts         America/Los_Angeles calendar, DST-safe reset times
  lib/progress.ts      pure game model: scoring, streaks, share text
  lib/storage.ts       localStorage persistence (first play vs. replays)
  components/          AerialMap (picks SatelliteMap or StoredMap), RoundPanel, RoundTrack, Completion, Pigeon, …
public/imagery/        stored Sentinel-2 images (the fallback)
scripts/imagery/       the script that rendered them
docs/                  how it was built, imagery licensing, deploying
```

- **Daily schedule.** Puzzle No. 1 is 2026-12-01. Days roll over at midnight in `America/Los_Angeles`. The schedule never ends and needs no upkeep; a date always gives the same three cities. From puzzle No. 16 days are built in order: each tier runs through its pool once per cycle in a fresh seeded order, a city never comes back within 40 puzzles (`MIN_GAP`), and if a day's three cities were ever served together before, one is swapped with a later slot of its own cycle. The tiers have 63, 64 and 65 cities (no common factor), so their cycles only all end on the same day once in about 718 years and there is nearly always a slot to swap with. Each time a city comes back, its view is turned a further quarter-turn (`heading`; north-up the first time, back to north on the reveal, with an N badge while turned). Tests check: the same three cities never come together twice in 500 years, no two days look the same in 2,000 years (the probe found the first repeats at about 600 and 2,900 years), and a fingerprint of the next 100 years (`tests/fixtures/schedule-fingerprints.json`) hasn't changed. Pools are ordered by each city's `slotId` (defaults to its `id`), so **replacing** a city without changing past days means giving the newcomer the old city's id as its `slotId` (Johannesburg does this for Lagos).
- **Adding cities: eras.** New cities join in an *era* that starts on a future puzzle (`ERA_STARTS` in `schedule.ts`); puzzles before it keep exactly the cities they always had. The 95 cities with `era: 1` joined from puzzle No. 16. Nothing needs adding for the game to keep going. To add more anyway: give them `era: 2`, append a start number a few days in the future to `ERA_STARTS`, render their images, regenerate the fingerprints (`UPDATE_SCHEDULE_SNAPSHOT=1 npx vitest run tests/schedule.test.ts`; only days before the new era must stay the same, so check the failing blocks are all after it first), and run `npm test`. Keep the three tier sizes free of a common factor. Never remove a city that has been played; replace it with `slotId` instead.
- **Answer checking.** Matching is case-, accent- and punctuation-insensitive, expands abbreviations (`St.` → saint, `D.C.` → dc) and forgives small typos, but only when the nearest match is the answer and not another known city. A known wrong city costs a view and reports "right country" when it is. An unrecognised word or a country name costs nothing. Duplicate guesses are refused.
- **Integrity.** Names, aliases and insights never reach the client before a round ends, and guesses are judged on the server. With live imagery on, the client does get each city's centre (the browser must ask MapTiler for those tiles), so a determined player could find it in dev tools. It's a casual game.
- **Progress.** Kept in `localStorage`, with no accounts. The first play of any puzzle is its permanent record. Replays are stored separately and never change a score or a streak. A streak counts consecutive puzzles completed on their own day.
- **Distance and direction.** A wrong guess that names a known city comes back with how far the answer is from it and which way: a compass needle in the guess log, a rounded distance, and a hot-to-freezing word. The server does the maths (rhumb-line bearing, the way a flat world map reads, so Los Angeles → New York is east; haversine distance) from coordinates in `src/server/data/coords.ts` and the challenge bank's centres. It's deliberately coarse so the game stays a game: the bearing snaps to eight compass points, and distances round to 10 km under 100 km, 50 km under 1,000, 100 km under 3,000 and 250 km beyond; anything under 30 km reads "under 30 km". Two wrong guesses usually triangulate a region, not a city.
- **Hints.** After the first miss, the server returns the city's continent, shown only when the player has no bearing to go on (they skipped instead of guessing). After the second miss it also sends a bigger clue, which the player opens with a button if they want it. The clue defaults to the country; cities where the country gives the answer away (Singapore, Monaco, Doha…) set their own `clue` instead.
- **Tiers.** Easy is the famous: Paris, New York, Los Angeles, Barcelona, Venice, Rio, Madrid, Agra and the like. Medium is well-known cities with a twist; hard is the rest.

## Brand

The mascot is a round, face-on pigeon with mismatched googly eyes and one unruly feather, drawn by hand as SVG in `src/components/Pigeon.tsx` (moods: idle, happy, wow, dizzy). It appears in the header, the favicon (`src/app/icon.svg`), the loading and error states, the results verdict, the help dialog and the 404 page. Colour accents beyond the paper, ink and cobalt base: `--cornflower` (sky, hints, the day's route) and `--purple` (pigeon neck, clues, streak), both defined in `globals.css`.

## Curating cities

Each entry in `src/server/data/cities.ts` has a stable `id`, a name, country, continent, aliases, difficulty, centre, three zoom levels (the scale each stored image was rendered at, for a 640 px viewport), a short `feature` label and a factual `insight`. Every city's three rendered views were reviewed for sharpness, cloud and new context at each stage. After changing a city's centre or zooms, re-render its images. `npm test` checks the bank's structure, including that no two cities share an alias.

## Deploying

The app is a standard Next.js app and deploys to Vercel (or any Node host). Set `NEXT_PUBLIC_MAPTILER_KEY` in the host's environment before building for live imagery; it is inlined at build time. Without it the site still works on the stored images that ship with it.

`NEXT_PUBLIC_SITE_URL` (optional, default `https://birdbraingame.vercel.app`) is the public address used in link previews, the sitemap and shared results.

## Checks and analytics

- **CI** (`.github/workflows/ci.yml`) runs typecheck, lint, tests and a production build on every pull request and push to `main`. **Dependabot** (`.github/dependabot.yml`) opens weekly update pull requests, which CI checks.
- **Web Analytics** (`@vercel/analytics`) counts page views. Poster QR codes point at `/p/1` … `/p/13` (one per poster, see `posters/`), which serve the game, so each poster's scans show up as that page's views. The game also sends custom events (`game_started`, `round_finished`, `day_finished`, `unknown_guess`, `share`; see `src/lib/analytics.ts`), which Vercel only stores on Pro plans; on Hobby they are ignored.
- **Link previews** use `src/app/opengraph-image.jpg`, rendered from `scripts/og/og.html` with `sh scripts/og/render.sh`.
- **Results map** land outlines come from Natural Earth (public domain) via `node scripts/world/build.mjs`.
