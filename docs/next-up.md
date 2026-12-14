# Next up

From an audit on 13 December 2026 (puzzle #13). Most of the list was done the same day on the `improvements` branch; what's left is at the top.

## Still to do

- **Ship before 16 December.** The new cities join from puzzle #16 (`ERA_STARTS` in `src/server/schedule.ts`). If this goes live after #16 has been played, change the era start to a later puzzle first, or #16 would change under people.
- **Check analytics in a few days.** Page views (including the poster pages `/p/1` … `/p/13`) show on the Hobby plan. The custom events (`round_finished`, `day_finished`, `unknown_guess`, `share`…) are only stored on Pro; upgrade if the tier balance and misspellings data is wanted.
- **Review the tiers using real scores** once there's data. Move a city only before it comes up, never after.
- **Test-print** one poster at "Actual size" and scan it from about two metres away before printing a batch. The QR codes now point at `/p/<n>`, so print only after the `improvements` branch is live.

## Done (December 2026)

- **City supply.** 95 new cities (63 / 64 / 65 per tier), joining in "era 1" from puzzle #16 without changing puzzles #1–#15.
- **Runs forever with no upkeep.** No city returns within 40 days; the same three cities never come together twice for about 600 years, and with views turned a quarter-turn on each return no two days look alike for about 2,900. The next 100 years are fingerprinted in a test. The archive pages its list, and saved progress packs old games so 40+ years of daily play fit in the browser.
- **Link previews** (`opengraph-image.jpg`, `twitter-image.jpg`), `robots.txt`, `sitemap.xml`, a web app manifest and home-screen icons.
- **Share text** links to the puzzle's own page on the main address.
- **Analytics events** and **per-poster QR addresses**.
- **Alternate names:** checked 87 common variants (Bombay, Saigon, Peking…); 81 already worked, and nicknames like Big Apple, Windy City and NOLA were added.
- **Results map** of the day's cities and your wrong guesses.
- **Accessibility:** darker heat colours for text (WCAG AA), the answer read out with the Next button, and a labelled busy state on Guess.
- **Imagery seams:** the renderer now prefers scenes from one season, colour-matches scenes to each other and feathers their edges. Agra, Busan, Zanzibar and Windhoek (dropped earlier for seams) are back, and Phoenix and Darwin were re-rendered.
- **Upkeep:** CI on every pull request, Dependabot, the `polish` branch deleted, Vercel CLI updated to 69.1.

## Maybe later

- A weekly "hard mode" puzzle (one city, only view 1).
- Themed weeks ("islands", "capitals", "rivers").
