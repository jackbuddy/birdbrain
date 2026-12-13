# Posters

Six US Letter (8.5 × 11 in) posters with a QR code to the game. Print `birdbrain-posters-letter.pdf` as is: "Actual size", not "Fit to page". Everything important is at least 0.5 in from the edge, so home printers' white margins only trim background colour.

| # | Idea | Notes |
|---|------|-------|
| 1 | **Which city is this?** The poster is a puzzle: Venice from view 2, with the answer printed upside down at the bottom. | Best on a café or classroom wall. |
| 2 | **Three looks.** Amsterdam at all three zooms, with the points for each. "This one's Amsterdam. Tomorrow's isn't." | Explains the game without words. |
| 3 | **Wrong is useful.** A big compass and a guess log (Madrid 500 km E, Lyon 550 km SW) that points to the answer. | Shows off the distance-and-direction feature. Answer upside down, top left. |
| 4 | **The pigeon.** "Racing pigeons can find their way home from 1,000 km away. Ours can't." | The mascot, deadpan. |
| 5 | **Tear-off flyer.** For notice boards: seven tabs, each with its own QR code. | Cut along the dashed lines. |
| 6 | **6/9 is good. 9/9 is showing off.** Dark, with the share card. | Heavy on ink; best printed at a print shop. |

Images are Birdbrain's stored Copernicus Sentinel-2 renders (open data, credited on the posters). MapTiler imagery can't be used: its terms forbid printing or storing it.

## Rebuild

```bash
pip install segno
python posters/build.py
```

Then print `posters/posters.html` to PDF from Chrome (Letter, margins none, background graphics on), or headless:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer --virtual-time-budget=8000 --print-to-pdf=posters/birdbrain-posters-letter.pdf "file://$PWD/posters/posters.html"
```

`posters.html?p=3` shows a single poster. The QR code points to `URL` in `build.py`; change it there if the game gets its own domain.
