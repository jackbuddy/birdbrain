/** Zoom levels in the bank are calibrated for this viewport width (CSS px). */
export const BASE_VIEWPORT = 640;

const EARTH_CIRCUMFERENCE = 40_075_016.686;
const TILE_SIZE = 512;

/** Keep the same ground area visible regardless of the viewport's size. */
export function viewportZoom(baseZoom: number, viewportWidth: number): number {
  if (!viewportWidth) return baseZoom;
  return baseZoom + Math.log2(viewportWidth / BASE_VIEWPORT);
}

/** Ground distance across a viewport of `widthPx` at a Web Mercator zoom. */
export function metersAcross(lat: number, zoom: number, widthPx: number): number {
  const metersPerPixel = (EARTH_CIRCUMFERENCE * Math.cos((lat * Math.PI) / 180)) / (TILE_SIZE * 2 ** zoom);
  return metersPerPixel * widthPx;
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  const km = meters / 1000;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}
