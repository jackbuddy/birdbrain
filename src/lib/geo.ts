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

/* ---------- Guess feedback: how far, and which way, the answer lies ---------- */

const EARTH_RADIUS_KM = 6371.0088;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Great-circle distance in km between two [lat, lng] points (haversine). */
export function distanceKm([lat1, lng1]: [number, number], [lat2, lng2]: [number, number]): number {
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Compass bearing (0 = north, clockwise) from `from` to `to` along a rhumb line: the
 * direction of a straight line on a flat (Mercator) world map, the way players picture
 * it. Los Angeles → New York reads as east, not the north-east a great circle sets off in,
 * and the shorter way round the date line is taken (Tokyo → Honolulu is east).
 */
export function bearingDeg([lat1, lng1]: [number, number], [lat2, lng2]: [number, number]): number {
  let dLng = rad(lng2 - lng1);
  if (Math.abs(dLng) > Math.PI) dLng -= Math.sign(dLng) * 2 * Math.PI;
  const clamp = (lat: number) => Math.max(-89.9, Math.min(89.9, lat));
  const dPsi = Math.log(Math.tan(Math.PI / 4 + rad(clamp(lat2)) / 2) / Math.tan(Math.PI / 4 + rad(clamp(lat1)) / 2));
  return (deg(Math.atan2(dLng, dPsi)) + 360) % 360;
}

export const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;
export type Compass = (typeof COMPASS)[number];

/** Snap a bearing to one of eight compass points: precise enough to steer, loose enough not to pinpoint. */
export function compassPoint(bearing: number): Compass {
  return COMPASS[Math.round((((bearing % 360) + 360) % 360) / 45) % 8];
}

export const COMPASS_ANGLE: Record<Compass, number> = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 };

export const COMPASS_WORD: Record<Compass, string> = {
  N: "north",
  NE: "northeast",
  E: "east",
  SE: "southeast",
  S: "south",
  SW: "southwest",
  W: "west",
  NW: "northwest",
};

/** Below this, the guess is practically on top of the answer. */
export const NEXT_DOOR_KM = 30;

/**
 * Round a distance so it helps without pinpointing: tight when close (where the
 * difference matters), coarse when far (where it doesn't).
 */
export function roundDistanceKm(km: number): number {
  if (km < NEXT_DOOR_KM) return 0;
  if (km < 100) return Math.round(km / 10) * 10;
  if (km < 1000) return Math.round(km / 50) * 50;
  if (km < 3000) return Math.round(km / 100) * 100;
  return Math.round(km / 250) * 250;
}

export function formatKm(roundedKm: number): string {
  return roundedKm === 0 ? `under ${NEXT_DOOR_KM} km` : `${roundedKm.toLocaleString("en-US")} km`;
}

export type Proximity = "nextdoor" | "close" | "warm" | "far" | "distant";

export function proximity(roundedKm: number): Proximity {
  if (roundedKm <= 150) return "nextdoor";
  if (roundedKm <= 600) return "close";
  if (roundedKm <= 2000) return "warm";
  if (roundedKm <= 6000) return "far";
  return "distant";
}

export const PROXIMITY_WORD: Record<Proximity, string> = {
  nextdoor: "Hot",
  close: "Warm",
  warm: "Lukewarm",
  far: "Cold",
  distant: "Freezing",
};
