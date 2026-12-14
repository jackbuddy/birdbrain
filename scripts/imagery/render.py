"""Render Birdbrain's stored city images from open Copernicus Sentinel-2 L2A data.

Data: Sentinel-2 Collection 1 L2A on AWS Open Data, found through Element 84's public STAC
catalogue (no account or key). Copernicus Sentinel data is free, full and open; credit it as
"Contains modified Copernicus Sentinel data <years>".

Run from the repo root (see scripts/imagery/README.md):
    node scripts/imagery/export-cities.mjs
    python scripts/imagery/render.py [--force] [city-id,city-id,...]

For each city it writes public/imagery/<key>/v1.webp, v2.webp, v3.webp (1024 px) and thumb.webp
(192 px), centred on the city's `center` at its three `zooms`, plus scripts/imagery/meta/<id>.json
listing the scenes used. Each image is a per-pixel median of the clearest scenes, with cloud and
shadow pixels (from the scene classification layer) masked out. <key> must match imageKey() in
src/server/imagery.ts.

Avoiding seams: scenes are preferred from the same time of year as the first (clearest-centre)
pick; each scene gets a gain and offset per band that match it to the others where they overlap;
and each scene fades in over 48 px from the edge of its footprint, so tile and swath edges blend.

To try a render without touching the repo, set IMAGERY_OUT (output root) and IMAGERY_CITIES
(a cities.json-style file).
"""
import hashlib, json, math, os, sys, time
from concurrent.futures import ThreadPoolExecutor

os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
os.environ.setdefault("CPL_VSIL_CURL_ALLOWED_EXTENSIONS", ".tif")
os.environ.setdefault("GDAL_HTTP_MAX_RETRY", "5")
os.environ.setdefault("GDAL_HTTP_RETRY_DELAY", "2")
os.environ.setdefault("VSI_CACHE", "TRUE")

import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.vrt import WarpedVRT
from PIL import Image, ImageFilter
from pystac_client import Client

OUT_PX = 1024
THUMB_PX = 192
MERC = 40075016.686
STAC = "https://earth-search.aws.element84.com/v1"
BAD_SCL = {0, 1, 3, 8, 9, 10}  # nodata, saturated, cloud shadow, cloud med/high, cirrus
MAX_SCENES = 9
OUT_ROOT = os.environ.get("IMAGERY_OUT", ".")  # set to try renders somewhere other than the repo


def day_of_year(it):
    return time.strptime(it.properties["datetime"][:10], "%Y-%m-%d").tm_yday


def season_match(it, target):
    """1 for a scene from the target time of year, falling to 0.2 six months away.
    Mixing seasons is what makes visible seams: a dry-season tile next to a green one."""
    if target is None:
        return 1.0
    d = abs(day_of_year(it) - target)
    d = min(d, 365 - d)
    return 0.2 + 0.8 * (1 + math.cos(math.pi * d / 182.5)) / 2


def lnglat_to_merc(lng, lat):
    x = math.radians(lng) * 6378137.0
    y = math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)) * 6378137.0
    return x, y


def span_units(zoom):
    """Projected (EPSG:3857) width of a 640 px viewport at a 512-px-tile zoom."""
    return MERC / (512 * 2**zoom) * 640


def grid(center, zoom, px):
    x, y = lnglat_to_merc(*center)
    s = span_units(zoom)
    return from_origin(x - s / 2, y + s / 2, s / px, s / px)


def open_level(href, target_res, native_res):
    """Open the coarsest overview that is still at least 1.5x finer than target_res."""
    level = -1
    with rasterio.open(href) as src:
        n = len(src.overviews(1))
    f = 2
    while level + 1 < n and native_res * f * 1.5 <= target_res:
        level += 1
        f *= 2
    return rasterio.open(href, overview_level=level) if level >= 0 else rasterio.open(href)


def warp(href, transform, px, native_res, resampling, count):
    target_res = transform.a
    with open_level(href, target_res, native_res) as src:
        with WarpedVRT(src, crs="EPSG:3857", transform=transform, width=px, height=px,
                       resampling=resampling, nodata=0) as vrt:
            return vrt.read(indexes=list(range(1, count + 1)))


def pick_scenes(client, center, wide_zoom):
    t = grid(center, wide_zoom, 96)
    # Search the whole widest extent so neighbouring tiles fill the edges.
    from rasterio.warp import transform_bounds
    x0, y1 = t.c, t.f
    x1, y0 = x0 + t.a * 96, y1 + t.e * 96
    bbox = transform_bounds("EPSG:3857", "EPSG:4326", x0, y0, x1, y1)
    def search(**geo):
        return list(client.search(
            collections=["sentinel-2-c1-l2a"],
            datetime="2022-01-01/2026-11-30",
            sortby=[{"field": "properties.eo:cloud_cover", "direction": "asc"}],
            **{"max_items": 50, "query": {"eo:cloud_cover": {"lt": 70}, "view:sun_elevation": {"gt": 25}}, **geo},
        ).items())
    # Find every Sentinel-2 tile touching the view (sample a 3x3 grid of points), then take
    # the clearest scenes of each tile: the centre's tile first, then the neighbours.
    lng0, lat0, lng1, lat1 = bbox
    tiles = []
    # A 5x5 grid: tiles overlap, and a coarser grid can miss one that only covers a corner.
    for fy in (0.5, 0.02, 0.98, 0.25, 0.75):
        for fx in (0.5, 0.02, 0.98, 0.25, 0.75):
            pt = [lng0 + (lng1 - lng0) * fx, lat0 + (lat1 - lat0) * fy]
            for it in client.search(collections=["sentinel-2-c1-l2a"], intersects={"type": "Point", "coordinates": pt},
                                    datetime="2026-01-01/2026-11-30", max_items=30).items():
                code = it.properties.get("grid:code")
                if code and code not in tiles:
                    tiles.append(code)
    # Skip scenes that only clip the tile's corner: they are "cloud free" because they are mostly empty.
    per_tile = [search(query={"eo:cloud_cover": {"lt": 70}, "view:sun_elevation": {"gt": 25},
                              "s2:nodata_pixel_percentage": {"lt": 60}, "grid:code": {"eq": code}},
                       max_items=14)
                + search(query={"eo:cloud_cover": {"lt": 40}, "grid:code": {"eq": code}}, max_items=4)
                for code in tiles]
    seen, items = set(), []
    for rank in range(14):
        for tile_items in per_tile:
            if rank < len(tile_items) and tile_items[rank].id not in seen:
                seen.add(tile_items[rank].id)
                items.append(tile_items[rank])
    def evaluate(scenes):
        out = []
        for it in scenes:
            try:
                scl = warp(it.assets["scl"].href, t, 96, 20, Resampling.nearest, 1)[0]
            except Exception as e:  # noqa: BLE001
                print("  scl fail", it.id, e, file=sys.stderr)
                continue
            ok = np.isin(scl, list(BAD_SCL), invert=True)
            clear = ok.sum() / max(1, (scl != 0).sum())
            if ok.sum() > 20:
                out.append((clear, (scl != 0).mean(), it, ok, scl != 0))
        return out

    cands = []
    for it in items[:84]:
        try:
            scl = warp(it.assets["scl"].href, t, 96, 20, Resampling.nearest, 1)[0]
        except Exception as e:  # noqa: BLE001
            print("  scl fail", it.id, e, file=sys.stderr)
            continue
        ok = np.isin(scl, list(BAD_SCL), invert=True)
        cover = (scl != 0).mean()
        clear = ok.sum() / max(1, (scl != 0).sum())
        if ok.sum() > 20:
            cands.append((clear, cover, it, ok, scl != 0))
    # Greedy: add the scene that clears the most pixels still seen fewer than 3 times.
    need = np.full((96, 96), 3)
    yy, xx = np.mgrid[0:96, 0:96]
    r = np.maximum(abs(yy - 47.5), abs(xx - 47.5))
    weight = np.where(r < 10, 40.0, np.where(r < 24, 6.0, 1.0))  # the guessing views sit in the middle
    chosen = []
    # The season is set by the first pick: the scene that sees most of the middle clearly.
    target = None
    while cands and len(chosen) < MAX_SCENES and need.max() > 0:
        raw = [((weight * (c[3] & (need > 0))).sum(), i) for i, c in enumerate(cands)]
        g, i = max((r * season_match(cands[i][2], target) + 0.001 * cands[i][0], i) for r, i in raw)
        if raw[i][0] < 1:
            break
        c = cands.pop(i)
        chosen.append(c)
        if target is None:
            target = day_of_year(c[2])
        need = need - (c[3] & (need > 0))
    # Make sure every pixel of the widest view has at least one clear look, where any scene has one.
    # (Coverage alone isn't enough: a scene can cover a pixel with nothing but cloud or swath-edge noise.)
    seen = np.zeros((96, 96), bool)
    for c in chosen:
        seen |= c[3]

    def fill_gaps(pool, limit):
        nonlocal seen
        while pool and len(chosen) < limit and (~seen).any():
            g, i = max(((c[3] & ~seen).sum() * season_match(c[2], target) + 0.001 * c[0], i) for i, c in enumerate(pool))
            if (pool[i][3] & ~seen).sum() < 1:
                break
            c = pool.pop(i)
            chosen.append(c)
            seen |= c[3]

    fill_gaps(cands, MAX_SCENES + 3)
    # Still a gap? It may sit beyond the swath edge of every orbit tried so far (the nodata filter
    # above prefers full scenes, which tend to come from one orbit). Try edge scenes from the others.
    if (~seen).any():
        from rasterio.warp import transform as reproject_points
        known = {c[2].id for c in chosen} | {c[2].id for c in cands}
        gy, gx = np.nonzero(~seen)
        picks = np.linspace(0, len(gy) - 1, min(4, len(gy))).astype(int)
        lngs, lats = reproject_points("EPSG:3857", "EPSG:4326",
                                      [t.c + t.a * (gx[i] + 0.5) for i in picks], [t.f + t.e * (gy[i] + 0.5) for i in picks])
        extra = []
        for lng, lat in zip(lngs, lats):
            for it in search(intersects={"type": "Point", "coordinates": [lng, lat]},
                             query={"eo:cloud_cover": {"lt": 30}, "view:sun_elevation": {"gt": 25}}, max_items=20):
                if it.id not in known:
                    known.add(it.id)
                    extra.append(it)
        fill_gaps(evaluate(extra), MAX_SCENES + 6)
    gains = harmonize(chosen, t)
    return [c[:3] + (g,) for c, g in zip(chosen, gains)]


def harmonize(chosen, t, px=96, rounds=3):
    """A gain and offset per scene and band that match it to the consensus of all scenes.
    Scenes from different dates differ in haze, sun angle and season; where one scene alone
    covers part of the view, that difference shows as a straight-edged block. Fitting each
    scene to the median of the others, where they overlap, removes the blocks."""
    rgbs, oks = [], []
    for c in chosen:
        rgb = warp(c[2].assets["visual"].href, t, px, 10, Resampling.average, 3).astype(np.float32)
        rgbs.append(rgb)
        oks.append(c[3] & (rgb.max(axis=0) > 2))
    n = len(chosen)
    gains = [(np.ones(3, np.float32), np.zeros(3, np.float32)) for _ in range(n)]
    for _ in range(rounds):
        adj = np.stack([r * g[:, None, None] + o[:, None, None] for r, (g, o) in zip(rgbs, gains)])
        new = []
        for k in range(n):
            others = [j for j in range(n) if j != k]
            if not others:
                new.append(gains[k])
                continue
            data = np.where(np.stack([oks[j] for j in others])[:, None], adj[others], np.nan)
            with np.errstate(all="ignore"):
                ref = np.nanmedian(data, axis=0)
            m = oks[k] & ~np.isnan(ref[0])
            if m.sum() < 150:  # too little overlap to judge: leave the scene as it is
                new.append(gains[k])
                continue
            g, o = np.ones(3, np.float32), np.zeros(3, np.float32)
            for b in range(3):
                x, y = rgbs[k][b][m], ref[b][m]
                # Match the middle 90% (percentiles, not mean/std, so a few clouds or boats don't skew it).
                x5, x95 = np.percentile(x, [5, 95])
                y5, y95 = np.percentile(y, [5, 95])
                g[b] = np.clip((y95 - y5) / max(1.0, x95 - x5), 0.6, 1.6)
                o[b] = np.clip(np.median(y) - g[b] * np.median(x), -60, 60)
            new.append((g, o))
        gains = new
    return gains


def composite(chosen, transform, px):
    stack, masks, ramps = [], [], []
    for clear, cover, it, (gain, offset) in chosen:
        rgb = warp(it.assets["visual"].href, transform, px, 10, Resampling.cubic if transform.a < 10 else Resampling.average, 3)
        scl = warp(it.assets["scl"].href, transform, px, 20, Resampling.nearest, 1)[0]
        has = (rgb.max(axis=0) > 2) & (scl != 0)  # swath edges hold stray 1s; they are not data
        rgb = np.where(has[None], rgb, 0)
        ok = np.isin(scl, list(BAD_SCL), invert=True) & has
        fit = np.clip(rgb.astype(np.float32) * gain[:, None, None] + offset[:, None, None], 1, 255)
        stack.append(np.where(has[None], fit, 0))
        masks.append(ok)
        ramps.append(edge_ramp(has))
    stack = np.stack(stack)  # n,3,h,w
    masks = np.stack(masks)  # n,h,w
    data = np.where(masks[:, None], stack, np.nan)
    med = np.nanmedian(data, axis=0)
    # Blend rather than switch: near the edge of a scene's footprint, fade it in, so the place
    # where the set of scenes changes (a tile or swath edge) doesn't show as a straight line.
    # Scenes far from the median at a pixel (a stray cloud, a boat, a flooded field) are left out.
    with np.errstate(invalid="ignore"):
        inlier = np.abs(np.nan_to_num(data) - med[None]).mean(axis=1) < 30
    w = np.stack(ramps) * masks * inlier
    wsum = w.sum(axis=0)
    blend = (np.nan_to_num(data) * w[:, None]).sum(axis=0) / np.maximum(wsum, 1e-6)
    use = wsum > 0.05
    med = np.where(use[None], blend, med)
    # Pixels no scene saw clearly: fall back to the median of whatever has data.
    hole = np.isnan(med[0])
    if hole.any():
        anyd = np.where((stack.max(axis=1) > 0)[:, None], stack, np.nan)
        fb = np.nanmedian(anyd, axis=0)
        med[:, hole] = fb[:, hole]
    empty = np.isnan(med[0])
    if empty.any():
        med = push_pull(med, water_near(med, empty), empty)
    return np.nan_to_num(med, nan=0.0), float(hole.mean())


def edge_ramp(has, r=48):
    """0 at the edge of a scene's footprint, rising to 1 at r pixels in. The view's own border
    isn't an edge: the scene carries on beyond it."""
    b = np.pad(has.astype(np.float32), r, mode="edge")
    for _ in range(2):  # two box blurs of radius r/2: a smooth ramp of total width about r
        b = box_blur(box_blur(b, r // 2, 0), r // 2, 1)
    b = b[r:-r, r:-r]
    return np.clip((b - 0.5) * 2, 0, 1) * has


def box_blur(a, k, axis):
    """Mean over a window of 2k+1 along one axis (edges padded with the edge value)."""
    p = np.pad(a, [(k + 1, k) if i == axis else (0, 0) for i in range(a.ndim)], mode="edge")
    c = np.cumsum(p, axis=axis, dtype=np.float64)
    n = a.shape[axis]
    hi = np.take(c, range(2 * k + 1, 2 * k + 1 + n), axis=axis)
    lo = np.take(c, range(0, n), axis=axis)
    return ((hi - lo) / (2 * k + 1)).astype(np.float32)


def water_near(img, empty):
    """Pixels to fill from: the darker (water) part of the known ring around the empty area.
    Empty areas are open sea beyond the satellite's coastal swath, so they take the sea's colour."""
    m = Image.fromarray((empty * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(41))
    ring = (np.asarray(m) > 0) & ~empty
    if ring.sum() < 50:
        return ~empty
    lum = np.nan_to_num(img).mean(axis=0)
    return ring & (lum <= np.percentile(lum[ring], 35))


def push_pull(img, known, fill):
    """Fill unknown pixels (open ocean beyond the satellite's swath) with a smooth blend of their surroundings."""
    c, h, w = img.shape
    vals = np.where(known[None], np.nan_to_num(img), 0.0)
    wts = known.astype(np.float32)
    levels = []
    while min(vals.shape[1:]) > 1:
        levels.append((vals, wts))
        hh, ww = vals.shape[1] // 2, vals.shape[2] // 2
        v = vals[:, : hh * 2, : ww * 2].reshape(c, hh, 2, ww, 2).sum(axis=(2, 4))
        wt = wts[: hh * 2, : ww * 2].reshape(hh, 2, ww, 2).sum(axis=(1, 3))
        vals, wts = v, wt
    mean = vals / np.maximum(wts, 1e-6)
    for v, wt in reversed(levels):
        up = np.stack([np.asarray(Image.fromarray(ch.astype(np.float32), mode="F").resize((v.shape[2], v.shape[1]), Image.BILINEAR)) for ch in mean])
        here = v / np.maximum(wt, 1e-6)
        a = np.clip(wt, 0, 1)[None]
        mean = here * a + up * (1 - a)
    out = img.copy()
    out[:, fill] = mean[:, fill]
    return out


def tone(rgb):
    lum = rgb.mean(axis=0)
    lo, hi = np.percentile(lum[lum > 0], [0.5, 99.8]) if (lum > 0).any() else (0, 255)
    x = np.clip((rgb - lo) / max(1.0, hi - lo), 0, None)
    x = x ** 0.9
    # Soft shoulder: bright desert and concrete keep their detail instead of clipping to white.
    knee = 0.72
    x = np.where(x < knee, x, knee + (1 - knee) * np.tanh((x - knee) / (1 - knee)))
    # Gentle saturation lift.
    g = x.mean(axis=0, keepdims=True)
    x = np.clip(g + (x - g) * 1.15, 0, 1)
    return (x * 255 + 0.5).astype(np.uint8).transpose(1, 2, 0)


def image_key(city_id):
    return hashlib.sha256(f"birdbrain-imagery:{city_id}".encode()).hexdigest()[:16]


def render_city(c, client, force=False):
    d = os.path.join(OUT_ROOT, "public", "imagery", image_key(c["id"]))
    meta_path = os.path.join(OUT_ROOT, "scripts", "imagery", "meta", f"{c['id']}.json")
    if not force and os.path.exists(meta_path) and os.path.exists(os.path.join(d, "thumb.webp")):
        return c["id"], "skip (already rendered; pass --force to redo)"
    os.makedirs(d, exist_ok=True)
    os.makedirs(os.path.dirname(meta_path), exist_ok=True)
    t0 = time.time()
    zooms = c["zooms"]
    chosen = pick_scenes(client, c["center"], zooms[2])
    if not chosen:
        return c["id"], "NO SCENES"
    holes = {}
    for name, z in [("v1", zooms[0]), ("v2", zooms[1]), ("v3", zooms[2])]:
        rgb, hole = composite(chosen, grid(c["center"], z, OUT_PX), OUT_PX)
        img = Image.fromarray(tone(rgb))
        if name == "v1":
            img = img.filter(ImageFilter.UnsharpMask(radius=1.6, percent=60, threshold=2))
        img.save(os.path.join(d, f"{name}.webp"), quality=80, method=6)
        if name == "v3":
            img.resize((THUMB_PX, THUMB_PX), Image.LANCZOS).save(os.path.join(d, "thumb.webp"), quality=80, method=6)
        holes[name] = round(hole, 4)
    meta = {
        "id": c["id"], "center": c["center"], "zooms": zooms, "unclear_fraction": holes,
        "scenes": [{"id": it.id, "date": it.properties["datetime"][:10], "clear": round(cl, 3), "cover": round(cv, 3),
                    "gain": [round(float(v), 3) for v in g], "offset": [round(float(v), 1) for v in o]}
                   for cl, cv, it, (g, o) in chosen],
    }
    with open(meta_path, "w") as f:
        json.dump(meta, f, indent=1)
        f.write("\n")
    return c["id"], f"ok {time.time() - t0:.0f}s scenes={len(chosen)}"


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv
    only = set(args[0].split(",")) if args else None
    cities = json.load(open(os.environ.get("IMAGERY_CITIES", os.path.join("scripts", "imagery", "cities.json"))))
    if only:
        cities = [c for c in cities if c["id"] in only]
    client = Client.open(STAC)
    workers = int(os.environ.get("WORKERS", "3"))

    def run(c):
        try:
            return render_city(c, client, force)
        except Exception as e:  # noqa: BLE001
            return c["id"], f"FAIL {type(e).__name__}: {e}"

    with ThreadPoolExecutor(workers) as ex:
        for cid, msg in ex.map(run, cities):
            print(cid, msg, flush=True)


if __name__ == "__main__":
    main()
