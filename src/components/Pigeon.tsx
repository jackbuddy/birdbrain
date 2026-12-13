import { useId } from "react";
import styles from "./Pigeon.module.css";

export type PigeonMood = "idle" | "happy" | "dizzy" | "wow";

interface Props {
  size?: number;
  mood?: PigeonMood;
  /** Gentle head-bob, for loading and idle moments. */
  bob?: boolean;
  className?: string;
  /** Accessible name; omit when the pigeon is decorative. */
  title?: string;
}

const INK = "#24211c";

/**
 * Birdbrain's mascot: a round grey pigeon, face-on, with mismatched googly eyes that
 * never quite agree on where to look, a tiny beak and one feather that won't lie flat.
 */
export default function Pigeon({ size = 40, mood = "idle", bob = false, className, title }: Props) {
  const id = useId().replace(/:/g, "");
  const neck = `neck-${id}`;
  return (
    <svg
      className={`${styles.pigeon} ${bob ? styles.bob : ""} ${className ?? ""}`}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <linearGradient id={neck} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--pigeon-purple, #8a72b8)" />
          <stop offset="1" stopColor="var(--pigeon-teal, #4f9a8c)" />
        </linearGradient>
      </defs>
      <path d="M15 64c0-11 7-17 17-17s17 6 17 17z" fill={`url(#${neck})`} />
      <g className={styles.head}>
        {/* The feather that won't lie flat */}
        <path d="M31 12c-1-4 1-7 4.5-7.5-1.6 1.8-1.4 4 .5 6.6z" fill="#8f94a3" />
        <circle cx="32" cy="31" r="20" fill="var(--pigeon-grey, #a9aebd)" />
        <ellipse cx="18.5" cy="38" rx="3.6" ry="2.2" fill="#f0a3b4" opacity="0.6" />
        <ellipse cx="45.5" cy="38" rx="3.6" ry="2.2" fill="#f0a3b4" opacity="0.6" />
        <Eyes mood={mood} />
        {/* Tiny beak with its white cere */}
        <path d="M29.6 36.2h5.6l-2.8 5.2z" fill="#f2a33a" stroke="#f2a33a" strokeWidth="1.4" strokeLinejoin="round" />
        <ellipse cx="32.4" cy="35.6" rx="2.9" ry="1.5" fill="#f7f3ea" />
      </g>
    </svg>
  );
}

function Eyes({ mood }: { mood: PigeonMood }) {
  if (mood === "happy") {
    return (
      <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" fill="none">
        <path d="M19.5 29q4.5-5 9 0" />
        <path d="M36 28q5-5.5 10 0" />
      </g>
    );
  }
  if (mood === "dizzy") {
    return (
      <g>
        <circle cx="24" cy="28" r="7.4" fill="#fff" />
        <circle cx="41" cy="27.5" r="8.6" fill="#fff" />
        <g stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round">
          <path d="M24 28m-3.6 0a3.6 3.6 0 1 1 3.6 3.6a2 2 0 1 1 1.8-2.2" />
          <path d="M41 27.5m-4.4 0a4.4 4.4 0 1 1 4.4 4.4a2.4 2.4 0 1 1 2.2-2.6" />
        </g>
      </g>
    );
  }
  const wow = mood === "wow";
  return (
    <g>
      <circle cx="24" cy="28" r="7.4" fill="#fff" />
      <circle cx="41" cy="27.5" r="8.6" fill="#fff" />
      {/* Pupils that disagree about where to look */}
      <circle cx={wow ? 24 : 26.2} cy={wow ? 28 : 30.2} r={wow ? 2.2 : 3.4} fill={INK} />
      <circle cx={wow ? 41 : 38.2} cy={wow ? 27.5 : 24.6} r={wow ? 2.4 : 3.8} fill={INK} />
    </g>
  );
}
