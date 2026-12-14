"""Build Birdbrain's printable posters.

    pip install segno
    python posters/build.py            # writes posters/posters.html
    (then print it to PDF; see posters/README.md)

The template marks each QR code as {{QR}} or {{QR fg=#hex bg=#hex}}; this swaps in a real,
vector QR code so it prints crisply at any size. Each poster's code points at its own address
(…/p/1 for the poster with id="p1"), which serves the game and lets Web Analytics count scans
per poster.
"""
import os
import re

import segno

URL = "https://birdbraingame.vercel.app"
HERE = os.path.dirname(os.path.abspath(__file__))


def qr_svg(url, fg="#17150f", bg="#f8f5ee"):
    # Q-level error correction: survives scuffs, folds and a bit of tape.
    qr = segno.make(url, error="q", micro=False)
    rows = list(qr.matrix_iter(scale=1, border=0))
    n = len(rows)
    quiet = 4  # the four-module margin scanners need
    path = "".join(f"M{x} {y}h1v1h-1z" for y, row in enumerate(rows) for x, dark in enumerate(row) if dark)
    return (
        f'<svg class="qr" viewBox="{-quiet} {-quiet} {n + 2 * quiet} {n + 2 * quiet}" shape-rendering="crispEdges" '
        f'role="img" aria-label="QR code for {url}"><rect x="{-quiet}" y="{-quiet}" width="{n + 2 * quiet}" '
        f'height="{n + 2 * quiet}" fill="{bg}"/><path d="{path}" fill="{fg}"/></svg>'
    )


def main():
    src = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()

    def swap(m, url):
        args = dict(re.findall(r"(\w+)=(#[0-9a-fA-F]{3,8})", m.group(1) or ""))
        return qr_svg(url, **args)

    # Split at each poster so its QR codes can carry that poster's number.
    parts = re.split(r'(<section class="page[^"]*" id="p(\d+)">)', src)
    out, url = parts[0], URL
    for i in range(1, len(parts), 3):
        url = f"{URL}/p/{parts[i + 1]}"
        out += parts[i] + re.sub(r"\{\{QR([^}]*)\}\}", lambda m: swap(m, url), parts[i + 2])
    # Shorthands: the wordmark (both i's dotted with a cobalt eye) and a camera frame's corner marks.
    out = out.replace("{{WM}}", '<span class="wm">b<span class="i">ı</span>rdbra<span class="i">ı</span>n</span>')
    out = out.replace("{{CORNERS}}", '<i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>')
    out = out.replace("{{HOST}}", URL.removeprefix("https://"))
    open(os.path.join(HERE, "posters.html"), "w", encoding="utf-8").write(out)
    print("wrote posters/posters.html;", segno.make(url, error="q").designator, "QR codes")


if __name__ == "__main__":
    main()
