# Imagery and licensing

Birdbrain lives or dies on its satellite imagery: the fun is spotting small details (a stadium, a canal, the shape of the blocks) and working out the city. This page records what we use, what we tried, and what we may and may not do with each source.

## What the game uses

| Layer | Source | Detail | Where it comes from at runtime | Cost |
| --- | --- | --- | --- | --- |
| Live (default) | MapTiler Satellite | Sub-metre in most cities: rooftops, trees, cars | The player's browser, straight from MapTiler | Free plan: 5,000 map sessions a month (one per page load), non-commercial use |
| Fallback | Copernicus Sentinel-2, rendered by us | 10 m per pixel: blocks, parks, coastlines, but blurry up close | Static files in `public/imagery/`, shipped with the site | Free |

The game shows MapTiler when it can and switches to the stored Sentinel-2 images when it can't: no key configured, key refused, monthly quota used up, MapTiler down, or the first view taking more than 9 seconds. After a failure the tab stays on stored imagery for the rest of the visit. Results-screen thumbnails always use the stored images.

## Why we can't store MapTiler images

It would solve quota and speed in one go, so it has come up more than once. MapTiler's Cloud terms forbid it on every plan:

- Section 7.2, Server-side Proxy & Caching: storing or redistributing map content "by using a screenshot or other static image" instead of calling their API is prohibited.
- Section 6.3: batch or bulk downloading of tiles is prohibited.
- Section 6.1: end users must request tiles directly from MapTiler; proxying needs written approval.
- Section 5.7: caching is allowed only in a single end user's own browser or app cache.

Source: https://www.maptiler.com/terms/cloud/ (read December 2026). The only licensed way to self-host MapTiler's high-resolution satellite imagery is a custom on-premises agreement through MapTiler sales, with no public price (their Standard on-prem plan, $2,500 a year, includes only medium-resolution satellite and caps users at 500 a month).

The same applies to Google, Apple and Bing imagery: no scraping, stitching or storing.

## Ways to grow beyond the free plan

- **MapTiler Flex** ($30 a month): 500,000 requests included, overage billed instead of paused, commercial use allowed.
- **Open government aerial photos** (10–60 cm, open or public-domain licences) could replace Sentinel-2 as the stored layer for cities in countries that publish them: the US (USDA NAIP), France (IGN), Spain (PNOA), the Netherlands (PDOK), Switzerland (swisstopo), Denmark, New Zealand (LINZ), Japan (GSI) and others. Each licence needs checking before use. These could be stored in the repo like the Sentinel-2 images.
- **A custom MapTiler licence** for stored high-resolution imagery, priced by their sales team.

## Sentinel-2: how the stored images are made

Copernicus Sentinel-2 Level-2A data is free, full and open under the Sentinel Data Legal Notice: it may be stored, modified and redistributed, commercially or not, with the credit "Contains modified Copernicus Sentinel data 2022–2026". We read it from AWS Open Data (found through the Element 84 Earth Search catalogue). No account is needed.

`scripts/imagery/render.py` does, for each city:

1. Finds Sentinel-2 tiles covering the widest view and searches each for clear scenes from 2022–2026.
2. Picks scenes greedily until every part of the view has three cloud-free observations, using the scene classification layer to mask clouds, shadows, snow and no-data.
3. Takes a per-pixel median of those scenes (removes cars, clouds and haze), fills any remaining gaps from the surrounding water colour, and applies a gentle tone curve.
4. Writes three 1024 px WebP views plus a thumbnail to `public/imagery/<hash of id>/`, and the scenes used to `scripts/imagery/meta/<id>.json`.

See the README for the commands. Known weak spots: Johannesburg and Marrakesh each have a small odd-coloured patch in their widest view.

## History

1. **Mapbox** satellite (first build). Dropped: it needed a payment account.
2. **MapTiler** satellite via their SDK. Sharp, but about 5 seconds to the first view and dependent on a live API.
3. **Stored Sentinel-2** only. Never breaks, loads instantly, but too blurry to see the details that make the game.
4. **MapTiler live, Sentinel-2 fallback** (current). The slow start turned out to be ours: MapTiler's ready-made style loads hidden road and label data that our "tiles ready" check waited on, and we pre-loaded all three zoom levels before showing anything. With an imagery-only style, the library downloading alongside the puzzle and only the widest view pre-loaded, the first view appears in under a second.
