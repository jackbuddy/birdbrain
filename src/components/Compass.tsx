import { COMPASS_ANGLE, type Compass as CompassPoint, type Proximity } from "@/lib/geo";
import styles from "./Compass.module.css";

interface Props {
  direction?: CompassPoint;
  /** Rounded km; 0 means "under 30 km", shown as a bullseye instead of an arrow. */
  distanceKm?: number;
  proximity?: Proximity;
  size?: number;
  /** Swing the needle round to its heading when it first appears. */
  animate?: boolean;
}

/**
 * A small compass dial whose needle points from a wrong guess toward the answer,
 * tinted by how close the guess was (warm colours near, cool colours far).
 */
export default function Compass({ direction, distanceKm, proximity, size = 40, animate = false }: Props) {
  const bullseye = distanceKm === 0;
  const angle = direction ? COMPASS_ANGLE[direction] : 0;
  return (
    <span
      className={`${styles.dial} ${proximity ? styles[proximity] : ""} ${animate ? styles.animate : ""}`}
      style={{ width: size, height: size, ["--angle" as string]: `${angle}deg` }}
      aria-hidden
    >
      <svg viewBox="0 0 40 40" width={size} height={size}>
        <circle cx="20" cy="20" r="18.5" className={styles.face} />
        {/* Ticks at the four cardinal points, north emphasised */}
        <path d="M20 3.5v3.2" className={styles.north} />
        <path d="M36.5 20h-2.6M20 36.5v-2.6M3.5 20h2.6" className={styles.tick} />
        {bullseye ? (
          <g className={styles.needle}>
            <circle cx="20" cy="20" r="8" fill="none" strokeWidth="2.4" stroke="currentColor" />
            <circle cx="20" cy="20" r="3.2" fill="currentColor" />
          </g>
        ) : direction ? (
          <g className={`${styles.needle} ${styles.turn}`}>
            <path d="M20 7.5 26 22h-4.2v10h-3.6V22H14z" fill="currentColor" />
          </g>
        ) : (
          <circle cx="20" cy="20" r="2.4" className={styles.tick} fill="currentColor" />
        )}
      </svg>
    </span>
  );
}
