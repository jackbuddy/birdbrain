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

/**
 * Birdbrain's mascot: a round, slightly baffled pigeon head in profile, facing right,
 * with the iridescent purple-green neck real pigeons have.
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
        <linearGradient id={neck} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--pigeon-purple, #8a72b8)" />
          <stop offset="0.55" stopColor="var(--pigeon-purple-deep, #6a559a)" />
          <stop offset="1" stopColor="var(--pigeon-teal, #4f9a8c)" />
        </linearGradient>
      </defs>
      {/* Neck, with its sheen */}
      <path d="M16 64c0-12 5-21 14-22.5 9.5-1 16 7 16.5 22.5z" fill={`url(#${neck})`} />
      <path d="M23 52c2.5-3.6 6.5-5.6 11-5.4" stroke="rgba(255,255,255,0.38)" strokeWidth="2" strokeLinecap="round" fill="none" />
      {/* Head */}
      <g className={styles.head}>
        {/* One unruly feather */}
        <path d="M26.5 10.6c-1.2-3.8-4.6-5.6-8-4.6 3 .6 4.6 2.6 5 5.4z" fill="#8e93a3" />
        <circle cx="30" cy="27" r="17" fill="var(--pigeon-grey, #a9aebd)" />
        <ellipse cx="25" cy="19" rx="9" ry="5.5" fill="#fff" opacity="0.22" />
        <ellipse cx="34.5" cy="34" rx="3.4" ry="2.2" fill="#e8a2b2" opacity="0.55" />
        {/* Beak and cere */}
        <path d="M44.5 23.8c4.4.4 8.2 2.2 10.6 4.9-3.6 1-7.2 1.2-10.9.8z" fill="#3f3833" />
        <ellipse cx="46.2" cy="24.4" rx="3.3" ry="2.1" fill="#f6f2ea" />
        <Eye mood={mood} />
      </g>
    </svg>
  );
}

function Eye({ mood }: { mood: PigeonMood }) {
  if (mood === "happy") {
    return <path d="M32 23.5q4-5 8 0" stroke="#17150f" strokeWidth="2.4" strokeLinecap="round" fill="none" />;
  }
  if (mood === "dizzy") {
    return (
      <g>
        <circle cx="36" cy="22" r="5.4" fill="#f29b38" />
        <path d="M36 22m-2.6 0a2.6 2.6 0 1 1 2.6 2.6a1.4 1.4 0 1 1 1.3-1.6" stroke="#17150f" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </g>
    );
  }
  const r = mood === "wow" ? 6.2 : 5.4;
  return (
    <g>
      <circle cx="36" cy="22" r={r} fill="#f29b38" />
      <circle cx="37.3" cy="21.4" r={mood === "wow" ? 2 : 2.7} fill="#17150f" />
      <circle cx="38.2" cy="20.4" r="0.9" fill="#fff" />
    </g>
  );
}
