"use client";

import Link from "next/link";
import Pigeon from "./Pigeon";
import Wordmark from "./Wordmark";
import styles from "./Header.module.css";

interface Props {
  meta?: React.ReactNode;
  streak?: number;
  onHelp?: () => void;
  active?: "play" | "archive";
}

export default function Header({ meta, streak, onHelp, active }: Props) {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand} aria-label="Birdbrain, today’s puzzle">
        <Pigeon size={34} className={styles.mascot} />
        <Wordmark />
      </Link>
      <div className={styles.meta}>{meta}</div>
      <nav className={styles.nav} aria-label="Main">
        {typeof streak === "number" && (
          <span className={styles.streak} title="Puzzles completed on their day, in a row">
            <span className="eyebrow">Streak</span>
            <span className={`num ${styles.streakNum}`}>{streak}</span>
          </span>
        )}
        <Link href="/archive" className={styles.link} aria-current={active === "archive" ? "page" : undefined}>
          Archive
        </Link>
        {onHelp && (
          <button type="button" className={styles.help} onClick={onHelp} aria-label="How to play">
            ?
          </button>
        )}
      </nav>
    </header>
  );
}
