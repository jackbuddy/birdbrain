# Birdbrain

A daily game of aerial observation. Every day there are three cities (easy, medium, hard), each seen straight down through real satellite imagery. A wrong guess pulls the camera back to show more of the city's setting. Name a city on the first view for 3 points, on the second for 2, on the third for 1. A perfect day is 9.

## Run it

```bash
cp .env.example .env.local   # then add your Mapbox token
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
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Yes | A Mapbox **public** token (`pk.…`). Restrict it by URL in the Mapbox account so it only works on your domains. |
| `NEXT_PUBLIC_MAPBOX_IMAGERY` | No | `auto` (default), `style` or `tiles`. See below. |

### Imagery

Imagery is **Mapbox Satellite** (the `satellite-v9` style: imagery only, no roads or labels), rendered with Mapbox GL JS and locked to a north-up, top-down camera that players can't pan or zoom. Attribution (the Mapbox logo, plus © Mapbox, © OpenStreetMap, © Maxar and "Improve this map") stays visible as Mapbox requires.

`NEXT_PUBLIC_MAPBOX_IMAGERY` picks how the imagery is delivered:

- `tiles` (default): the Static Tiles API, used as a GL JS raster source. It works on a Mapbox account **without a payment method**.
- `style`: the Raster Tiles API, which is included with GL JS map loads and is much cheaper at scale, but needs a payment method on the Mapbox account.
- `auto`: tries `style` and falls back to `tiles`.

**Budget without a payment method.** A Mapbox trial account allows 20,000 Static Tiles requests, 5,000 GL JS map loads and 5,000 Static Images a month. One complete game, measured with every view plus all three reveals, costs about **110 tiles**, so about **180 complete games a month**. Mapbox sends a 12-hour cache header, so refreshes and same-day revisits on one device don't count again. Once the quota is used up, imagery may stop loading until the next month, and players will see the "view clouded over" message.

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

- **Daily schedule.** Puzzle No. 1 is 2026-12-01. Days roll over at midnight in `America/Los_Angeles`. Each difficulty pool is shuffled once per cycle with a seeded PRNG, so a date always gives the same three cities in the same order. **Editing, adding or removing a city changes the shuffle**, which reorders past puzzles. To grow the bank without that, pin the published days first (for example, freeze `citiesForNumber` output for numbers up to today).
- **Answer checking.** Matching is case-, accent- and punctuation-insensitive, expands abbreviations (`St.` → saint, `D.C.` → dc) and forgives small typos, but only when the nearest match is the answer and not another known city. A known wrong city costs a view and reports "right country" when it is. An unrecognised word or a country name costs nothing. Duplicate guesses are refused.
- **Integrity.** Names, aliases and insights never reach the client before a round ends. The map does need each round's coordinates, so a determined player could reverse-geocode them. Validation happens on the server, but this is a casual game, not a cheat-proof one.
- **Progress.** Kept in `localStorage`, with no accounts. The first play of any puzzle is its permanent record. Replays are stored separately and never change a score or a streak. A streak counts consecutive puzzles completed on their own day.
- **Hint.** After the second miss, the server returns the city's continent for the final view.

## Curating cities

Each entry in `src/server/data/cities.ts` has a stable `id`, a name, country, continent, aliases, difficulty, centre, three zoom levels (calibrated for a 640 px viewport and scaled to the real viewport size) plus a reveal zoom, a short `feature` label and a factual `insight`. Every launch city's three views were checked against the actual Mapbox imagery for sharpness, cloud and new context at each stage. `npm test` checks the bank's structure, including that no two cities share an alias.

## Deploying

The app is a standard Next.js app and deploys to Vercel as-is. Set `NEXT_PUBLIC_MAPBOX_TOKEN` in the project's environment variables, then add the deployed domain to the token's URL restrictions in Mapbox.
