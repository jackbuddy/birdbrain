# How Birdbrain was built

A short record of the brief, the decisions and why they were made, for anyone picking the project up.

## The brief

A daily game of aerial observation: three cities a day (easy, medium, hard), each shown straight down from above. Name it on the first view for 3 points, the second for 2, the third for 1; a perfect day is 9. Guesses are typed with no autocomplete. The camera can't be panned or zoomed by the player: each wrong guess pulls it back to show more context. A daily schedule in Pacific time, an archive, streaks and a spoiler-free share card.

Ground rules from the start:

- Real, licensed satellite imagery with proper attribution. No scraping or stitching Google, Apple or Bing maps, no bulk-downloading proprietary tiles, and no AI-generated images.
- No secrets in the code. Keys go in environment variables, with an `.env.example`.

## Decisions

**Game feel.** The first version was too hard. The easy tier was cut to 20 cities almost everyone knows (Paris, New York, Los Angeles, San Francisco, Barcelona, Venice, Rio, Tokyo…), medium and hard took the rest (32 and 45). Hints were added so a miss still feels like progress: after one wrong guess the player sees the continent; after two they can open a bigger clue, normally the country, or a hand-written clue where the country would give it away (Singapore, Monaco, Doha, Reykjavík…).

**Distance and direction (December 2026).** The continent hint was too vague to steer by. A wrong guess now reports how far away the answer is and which way, like a compass: the needle points from the guess toward the answer and is coloured by distance. Two choices keep it from making the game trivial: the bearing snaps to eight points and the distance is rounded more coarsely the further off you are, and it only works for real cities, so each probe still costs a view. Bearings follow a straight line on a flat world map rather than a great circle, because that's how players picture "which way" (a great circle from New York to Tokyo heads north over the pole, which reads as a bug). The guess log replaced the old points meter, and the reveal now pulls the camera back past the last view to show the whole city in its setting.

**Answer checking.** Forgiving on spelling, accents, abbreviations and small typos, but only when the nearest known city is the answer. A real but wrong city costs a view and says "right country" when it is. Unknown words and country names cost nothing.

**No accounts.** Progress lives in the browser's local storage. The first play of a puzzle is its permanent record; replays never change a score or streak.

**Stored imagery gaps (December 2026).** A play-through showed a black wedge in Ho Chi Minh City's fallback image and a flat patch in Johannesburg's. Both were places no chosen scene had a clear view of: the render script found too few Sentinel-2 tiles and orbits, and treated stray 1-valued pixels at swath edges as data. `scripts/imagery/render.py` now samples tiles on a 5×5 grid, ignores swath-edge noise, requires a clear look at every pixel, and when one is missing searches for scenes at the gap itself. Both cities were re-rendered and now have no gaps.

**Imagery.** The biggest thread of the project; see [imagery.md](imagery.md). In short: Mapbox (needed payment) → MapTiler (sharp but slow, live API) → stored Sentinel-2 (reliable but blurry) → MapTiler live with Sentinel-2 as an automatic fallback, made fast.

**Brand.** The wordmark "birdbrain" in Bricolage Grotesque with cobalt dots, a paper-and-ink palette with subtle cornflower and pigeon-purple accents, and a hand-drawn pigeon mascot: round, face-on, mismatched googly eyes, a little dim. It shows up in the header, favicon, loading and error states, results, help and 404.

**Hosting.** Vercel, deployed automatically from the GitHub repo. See [deploying.md](deploying.md).

## Known limitations

- With live imagery the browser needs each city's coordinates, so a determined player could cheat via dev tools.
- MapTiler's free plan is non-commercial and capped at 5,000 sessions a month; past that, players see the blurrier stored images until the month resets.
- Changing the city list reorders past puzzles (see "Daily schedule" in the README for how to avoid it).
- Two stored images (Johannesburg, Marrakesh) have a small patch in their widest view.
