import { viewportZoom } from "@/lib/geo";
import { satelliteTileUrl } from "@/lib/imagery";
import styles from "./SatelliteThumb.module.css";

const TILE = 256;

/**
 * A small north-up satellite picture centred on `center`, assembled from
 * MapTiler raster tiles (a handful of plain image requests).
 */
export default function SatelliteThumb({
  center,
  zoom,
  size,
  alt,
  className,
}: {
  center: [number, number];
  /** Zoom calibrated for the 640 px game viewport (512 px tile scale). */
  zoom: number;
  /** Layout width the zoom is fitted to; the picture scales with its box (positions are in %). */
  size: number;
  alt: string;
  className?: string;
}) {
  // 512 px-scale zoom z equals 256 px-scale zoom z + 1. MapTiler's satellite tiles are
  // 512 px images on the 256 px grid, so this level is already sharp on high-DPI screens.
  const zf = Math.max(1, viewportZoom(zoom, size) + 1);
  const zt = Math.min(18, Math.ceil(zf));
  const scale = Math.pow(2, zf - zt); // CSS px per tile px
  const shown = TILE * scale;
  const n = Math.pow(2, zt);
  const [lng, lat] = center;
  const s = Math.sin((lat * Math.PI) / 180);
  const cx = ((lng + 180) / 360) * n; // in tile units
  const cy = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n;
  const half = size / 2 / shown;
  const tiles: { x: number; y: number; left: number; top: number }[] = [];
  for (let y = Math.floor(cy - half); y <= Math.floor(cy + half); y++) {
    for (let x = Math.floor(cx - half); x <= Math.floor(cx + half); x++) {
      tiles.push({ x: ((x % n) + n) % n, y, left: size / 2 + (x - cx) * shown, top: size / 2 + (y - cy) * shown });
    }
  }
  const pct = (v: number) => `${(v / size) * 100}%`;
  return (
    <div className={`${styles.thumb} ${className ?? ""}`} role="img" aria-label={alt}>
      {tiles.map((t) => (
        // eslint-disable-next-line @next/next/no-img-element -- MapTiler tiles are served and licensed by MapTiler
        <img
          key={`${t.x}/${t.y}`}
          src={satelliteTileUrl(zt, t.x, t.y)}
          alt=""
          loading="lazy"
          style={{ left: pct(t.left), top: pct(t.top), width: pct(shown), height: pct(shown) }}
        />
      ))}
    </div>
  );
}
