"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { dateForNumber, formatNumber, formatPuzzleDate, todayNumber } from "@/lib/daily";
import { MAX_SCORE, completedOnTime, computeStats, isComplete, totalScore } from "@/lib/progress";
import { useSaved } from "@/lib/storage";
import Header from "./Header";
import styles from "./Archive.module.css";

const PAGE = 60;

export default function Archive() {
  const { saved, hydrated } = useSaved();
  // Read the clock only on the client, after hydration.
  const today = hydrated ? todayNumber() : null;

  const stats = useMemo(() => (today ? computeStats(saved.daily, today) : null), [saved.daily, today]);
  // The list grows by one a day forever, so show recent puzzles and load older ones on request.
  const [shown, setShown] = useState(PAGE);
  const numbers = today ? Array.from({ length: Math.min(today, shown) }, (_, i) => today - i) : [];

  return (
    <>
      <Header streak={hydrated ? stats?.streak : undefined} active="archive" />
      <main className={styles.main}>
        <div className={styles.intro}>
          <p className="eyebrow">Archive</p>
          <h1 className={styles.title}>Every flight so far.</h1>
          <p className={styles.lede}>
            Play any past puzzle. Your first play of a puzzle is the one that counts, and only puzzles finished on their own
            day keep a streak alive.
          </p>
          {stats && hydrated && (
            <dl className={styles.stats}>
              <div>
                <dt className="eyebrow">Streak</dt>
                <dd className="num">{stats.streak}</dd>
              </div>
              <div>
                <dt className="eyebrow">Best streak</dt>
                <dd className="num">{stats.bestStreak}</dd>
              </div>
              <div>
                <dt className="eyebrow">Best score</dt>
                <dd className="num">{stats.bestScore ?? "—"}</dd>
              </div>
              <div>
                <dt className="eyebrow">Played</dt>
                <dd className="num">{stats.played}</dd>
              </div>
            </dl>
          )}
        </div>

        <ol className={styles.list}>
          {numbers.map((n) => {
            const g = hydrated ? saved.daily[n] : undefined;
            const done = g && isComplete(g);
            const score = done ? totalScore(g) : null;
            const status = done ? (completedOnTime(g) ? "On the day" : "Played later") : g ? "In progress" : "Not played";
            return (
              <li key={n}>
                <Link href={n === today ? "/" : `/play/${n}`} className={styles.row}>
                  <span className={`num ${styles.no}`}>No. {formatNumber(n)}</span>
                  <span className={styles.date}>
                    {formatPuzzleDate(dateForNumber(n), "short")}
                    {n === today && <span className={styles.today}>Today</span>}
                  </span>
                  <span className={styles.status}>{status}</span>
                  <span className={styles.bar} aria-hidden>
                    {score !== null && <i style={{ width: `${(score / MAX_SCORE) * 100}%` }} />}
                  </span>
                  <span className={`num ${styles.score}`}>
                    {score !== null ? (
                      <>
                        <b>{score}</b>/{MAX_SCORE}
                      </>
                    ) : (
                      "—"
                    )}
                  </span>
                  <span className={styles.arrow} aria-hidden>
                    →
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        {today !== null && today > shown && (
          <button type="button" className={styles.more} onClick={() => setShown((s) => s + PAGE * 2)}>
            Show older puzzles
          </button>
        )}
      </main>
    </>
  );
}
