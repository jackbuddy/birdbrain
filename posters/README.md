# Posters

Thirteen US Letter (8.5 × 11 in) posters with a QR code to the game. Print `birdbrain-posters-letter.pdf` as is: "Actual size", not "Fit to page". Everything important is at least 0.5 in from the edge, so home printers' white margins only trim background colour.

None of them name the city in the picture, except that poster 8 tells you one of its two cities is in Europe. Every poster ends at the QR code.

| # | Poster | Image |
|---|--------|-------|
| 1 | **Which city is this?** A lagoon city at view 2, unlabelled. | Venice |
| 2 | **Which city is this?** Full-bleed desert city, with the hint "it's not Las Vegas". | Cairo |
| 3 | **You've heard of this city. Ever seen it like this?** | New York |
| 4 | **Where are we?** The view through a plane window, shade half down. | Rio de Janeiro |
| 5 | **Know it yet?** One city at all three views, with the points each is worth. No reveal. | Amsterdam |
| 6 | **3 points if you know it now. 1 if you need the wide shot.** | Barcelona |
| 7 | **The answer's in the details.** A wide view with a magnified loupe on the centre. | Cape Town |
| 8 | **One is in Europe. One isn't.** Two cities planned around radiating avenues. | Paris, Washington, D.C. |
| 9 | **How many can you name?** Nine numbered cities. | Istanbul, Cairo, Valletta, Brasília, Hong Kong, Honolulu, Bordeaux, Lisbon, Marrakesh |
| 10 | **How far can you get?** Easy, medium and hard, using each city's real tier. | New York, Saint Petersburg, Abu Dhabi |
| 11 | **New cities every midnight.** A week of slices. | Seven of the above |
| 12 | **Three cities are waiting.** The QR code is the camera view; it scans from across a room. | — |
| 13 | **Tear-off flyer** for notice boards: seven tabs, each with its own QR code. Cut along the dashed lines. | — |

Images are Birdbrain's stored Copernicus Sentinel-2 renders (open data, credited on the posters). MapTiler imagery can't be used: its terms forbid printing or storing it.

## Rebuild

```bash
pip install segno
python posters/build.py
```

`sh posters/render.sh` renders a preview PNG of each into `posters/previews/`. Then print `posters/posters.html` to PDF from Chrome (Letter, margins none, background graphics on), or headless:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer --virtual-time-budget=8000 --print-to-pdf=posters/birdbrain-posters-letter.pdf "file://$PWD/posters/posters.html"
```

`posters.html?p=3` shows a single poster. Each poster's QR code points to `URL/p/<number>` (`URL` is set in `build.py`; change it there if the game gets its own domain). Those pages serve the game, and Web Analytics counts their views, so you can see which posters people scan.
