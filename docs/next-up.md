# Next up

A to-do list from a quick audit on 13 December 2026 (puzzle #13). Most urgent first.

## 1. Add more cities before the repeats start (urgent)

Each tier is a fixed pool that gets reshuffled once it runs out (`src/server/schedule.ts`). Puzzle #1 was 1 December, so:

| Tier | Cities | First repeat |
|---|---|---|
| Easy | 20 | **#21, 21 December 2026** (8 days away) |
| Medium | 32 | #33, 2 January 2027 |
| Hard | 45 | #46, 15 January 2027 |

Daily players will see the same easy cities again within three weeks. To fix it:
- Render about 40 more easy cities and 30 more medium ones with `scripts/imagery/render.py` (see `docs/imagery.md`). Check every render for gaps, as we had to with Ho Chi Minh City and Johannesburg.
- Add an index to `schedule.ts` so that cities added later don't reorder puzzles people have already played. Then test that puzzles #1–#13 stay the same.
- Add a test that fails if any pool would repeat within the next 60 days.

## 2. Sharing and getting found

- **Link preview image.** At the moment there's only `icon.svg`, so links pasted into iMessage, Discord or Instagram show no picture. Add `opengraph-image` (with a Twitter one too) using a Sentinel image that doesn't give away a city, plus "Which city is this?". This is the online version of poster 1.
- Check the share text from the results screen on a phone. It should lead with the score grid and the link, and must never name a city.
- Add `robots.ts`, `sitemap.ts` and `manifest.ts` (so "Add to Home Screen" gets a proper icon and name).

## 3. Use the new analytics

- Check in a few days that visits show up in the Vercel dashboard. If the tab says analytics is off, turn it on.
- Record a few custom events with `track()` from `@vercel/analytics`: game started, round finished (tier and points), day finished (total score), share tapped, archive puzzle opened. They answer the real questions: where people drop off, and whether hard is too hard. Score spread by tier is what tells us whether a 6/9 is a good day.
- Add a `?ref=poster` to the poster QR codes (one value per poster) to see which designs bring people in. If you do, rebuild the PDF; `build.py` sets the URL in one place.

## 4. Game feel

- **Spelling and alternate names.** Look at which wrong guesses come up most once there's data (e.g. "Bombay", "Saigon", "Kyiv/Kiev", "NYC"), and add aliases to the gazetteer so a right answer is never marked wrong.
- **Review the tiers using real scores.** If a "medium" city scores lower on average than the hard ones, move it to the other tier (before it comes up, never after).
- **Results screen:** after finishing, show a small map with where each city was, and how far off each wrong guess was. The data is already there (`distanceKm`, `direction`).
- **Countdown to the next puzzle** on the results screen, if it isn't already prominent.
- **Keyboard and screen reader pass.** Tab through a whole game, check focus after each guess, and check that the compass and score messages are announced. The design-skills `accessibility-audit` skill can do this.

## 5. Upkeep

- Delete the leftover `polish` branch on GitHub (already merged).
- Update the Vercel CLI (63.1 → 69.1): `npm i -g vercel@latest`.
- Turn on Dependabot or Renovate for the repo, so Next.js and React security fixes don't get missed.
- Add a GitHub Actions check that runs typecheck, lint, tests and build on every pull request, so changes like the analytics PR get checked automatically.
- Test-print one poster page at "Actual size" and scan it from about two metres away before printing a batch.

## Maybe later

- A weekly "hard mode" puzzle (one city, only view 1).
- Themed weeks ("islands", "capitals", "rivers") once the pools are bigger.
- Print a batch of posters: try 2 at school first, and use `?ref=` to compare them.
