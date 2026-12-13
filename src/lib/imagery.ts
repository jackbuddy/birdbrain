/**
 * Imagery provider: MapTiler Satellite (imagery only, no labels or roads).
 * The key is a public browser key: restrict it to your domains in MapTiler Cloud.
 */
export const MAPTILER_KEY = process.env.NEXT_PUBLIC_MAPTILER_KEY ?? "";

/** Raster satellite tiles (512 px images on the 256 px tile grid), for the results thumbnails. */
export const SATELLITE_TILESET = "satellite-v2";

export function satelliteTileUrl(z: number, x: number, y: number) {
  return `https://api.maptiler.com/tiles/${SATELLITE_TILESET}/${z}/${x}/${y}.jpg?key=${MAPTILER_KEY}`;
}

export const ATTRIBUTION_LINKS = [
  { label: "© MapTiler", href: "https://www.maptiler.com/copyright/" },
  { label: "© OpenStreetMap contributors", href: "https://www.openstreetmap.org/copyright" },
] as const;
