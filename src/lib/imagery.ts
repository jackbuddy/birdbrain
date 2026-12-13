/**
 * Imagery: stored images rendered from Copernicus Sentinel-2 data (scripts/imagery/render.py).
 * Sentinel data is free, full and open; any use must credit it as below. Update the years
 * if the images are re-rendered from newer scenes.
 */
export const IMAGERY_CREDIT = "Contains modified Copernicus Sentinel data 2022–2026";
export const IMAGERY_CREDIT_HREF =
  "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice";

/**
 * Live imagery: MapTiler Satellite, loaded straight from MapTiler in the browser (their
 * terms forbid storing or proxying it). The key is a public browser key: restrict it to
 * your domains in MapTiler Cloud. Without a key, or whenever MapTiler fails, the game
 * falls back to the stored Sentinel-2 images above.
 */
export const MAPTILER_KEY = process.env.NEXT_PUBLIC_MAPTILER_KEY ?? "";

/** Stored images were rendered this many zoom levels wider than the live views. */
export const LIVE_ZOOM_OFFSET = 1.7;
