# Birdbrain

A daily game of aerial observation. Every day there are three cities (easy, medium, hard), each seen straight down through real satellite imagery. A wrong guess pulls the camera back to show more of the city's setting. Name a city on the first view for 3 points, on the second for 2, on the third for 1. A perfect day is 9.

## Run it

```bash
cp .env.example .env.local   # then add your MapTiler key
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

## Environment

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_MAPTILER_KEY` | Yes | A MapTiler API key. It is visible in the browser by design: in MapTiler Cloud, limit it to your domains (Allowed HTTP origins). |

### Imagery

Imagery is **MapTiler Satellite** (imagery only: the style's road and label layers are switched off), drawn with the MapTiler SDK (built on MapLibre GL JS) and locked to a north-up, top-down camera that players can't pan or zoom. The MapTiler logo and "© MapTiler © OpenStreetMap contributors" stay visible, as the free plan requires.

**Free plan budget.** No card is needed. The free plan includes **5,000 map sessions** and 100,000 API requests a month. The game map uses the SDK, so each page load that shows the map is one session, however many tiles it draws: about **5,000 games a month**. The three results thumbnails are plain tile requests (a few dozen requests per finished game) and count against the 100,000. When either allowance runs out, MapTiler **pauses imagery until the next month** (it never bills), and players see the "view clouded over" message. MapTiler also rate-limits bursts on the free plan, so don't bulk-download tiles with this key.

**Licence.** MapTiler's free plan is for personal and non-commercial use. A commercial launch (ads, paid features) needs a paid MapTiler plan.

## How it works

```
src/
  app/                 routes: / (today), /play/[n] (archive), /archive, /api/*
  app/api/challenge    GET  ?n= → public round data (centres + zooms, no answers)
  app/api/guess        POST → stateless judge; answers only come back once a round ends
  server/data/cities.ts   the curated bank: 96 cities, 32 per difficulty (server-only)
  server/data/gazetteer.ts world cities and countries, used to recognise guesses
  server/schedule.ts   deterministic date → three cities
  server/judge.ts      answer matching (aliases, accents, typos, countries)
  lib/daily.ts         America/Los_Angeles calendar, DST-safe reset times
  lib/progress.ts      pure game model: scoring, streaks, share text
  lib/storage.ts       localStorage persistence (first play vs. replays)
  components/          AerialMap, RoundPanel, RoundTrack, Completion, Archive, …
```

- **Daily schedule.** Puzzle No. 1 is 2026-12-01. Days roll over at midnight in `America/Los_Angeles`. Each difficulty pool is shuffled once per cycle with a seeded PRNG, so a date always gives the same three cities in the same order. Pools are ordered by each city's `slotId` (defaults to its `id`), so **replacing** a city without changing past days means giving the newcomer the old city's id as its `slotId` (Johannesburg does this for Lagos). **Adding or removing** a city changes the shuffle and reorders past puzzles; to grow the bank, pin the published days first (for example, freeze `citiesForNumber` output for numbers up to today).
- **Answer checking.** Matching is case-, accent- and punctuation-insensitive, expands abbreviations (`St.` → saint, `D.C.` → dc) and forgives small typos, but only when the nearest match is the answer and not another known city. A known wrong city costs a view and reports "right country" when it is. An unrecognised word or a country name costs nothing. Duplicate guesses are refused.
- **Integrity.** Names, aliases and insights never reach the client before a round ends. The map does need each round's coordinates, so a determined player could reverse-geocode them. Validation happens on the server, but this is a casual game, not a cheat-proof one.
- **Progress.** Kept in `localStorage`, with no accounts. The first play of any puzzle is its permanent record. Replays are stored separately and never change a score or a streak. A streak counts consecutive puzzles completed on their own day.
- **Hint.** After the second miss, the server returns the city's continent for the final view.

## Curating cities

Each entry in `src/server/data/cities.ts` has a stable `id`, a name, country, continent, aliases, difficulty, centre, three zoom levels (calibrated for a 640 px viewport and scaled to the real viewport size) plus a reveal zoom, a short `feature` label and a factual `insight`. Every city's three views were checked against the actual MapTiler imagery for sharpness, cloud and new context at each stage. `npm test` checks the bank's structure, including that no two cities share an alias.

## Deploying

The app is a standard Next.js app and deploys to Vercel as-is. Set `NEXT_PUBLIC_MAPTILER_KEY` in the project's environment variables (it is read at build time), then add the deployed domain to the key's allowed origins in MapTiler Cloud.
