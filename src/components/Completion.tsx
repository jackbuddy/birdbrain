"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { SITE_URL } from "@/lib/site";
import { event } from "@/lib/analytics";
import Link from "next/link";
import type { PublicChallenge } from "@/lib/types";
import { formatNumber } from "@/lib/daily";
import { IMAGERY_CREDIT, IMAGERY_CREDIT_HREF, MAPTILER_KEY } from "@/lib/imagery";
import {
  MAX_SCORE,
  VIEWS_PER_ROUND,
  difficultyLabel,
  pointsFor,
  shareText,
  totalScore,
  verdictLine,
  type GameRecord,
  type Stats,
} from "@/lib/progress";
import Countdown from "./Countdown";
import ResultsMap from "./ResultsMap";
import Pigeon from "./Pigeon";
import styles from "./Completion.module.css";

function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const length = reduced ? 0 : duration;
    let raf = 0;
    const start = performance.now();
    const step = (t: number) => {
      const p = length === 0 ? 1 : Math.min(1, (t - start) / length);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

interface Props {
  game: GameRecord;
  challenge: PublicChallenge;
  stats: Stats | null;
  isToday: boolean;
  isReplay: boolean;
  canReplay: boolean;
  onReplay: () => void;
  onNewDay: () => void;
}

export default function Completion({ game, challenge, stats, isToday, isReplay, canReplay, onReplay, onNewDay }: Props) {
  const score = totalScore(game);
  const shown = useCountUp(score);
  const difficulties = challenge.rounds.map((r) => r.difficulty);
  const [newDay, setNewDay] = useState(false);

  return (
    <main className={styles.main}>
      <section className={styles.hero}>
        <p className="eyebrow">
          {isReplay ? "Replay" : `No. ${formatNumber(challenge.number)}`} · {isToday ? "Today’s flight" : "From the archive"}
        </p>
        <div className={styles.score} aria-label={`${score} out of ${MAX_SCORE}`}>
          <span className={styles.scoreNum}>{shown}</span>
          <span className={styles.scoreOf}>/{MAX_SCORE}</span>
        </div>
        <div className={styles.verdictRow}>
          <Pigeon size={64} mood={score >= 7 ? "happy" : score >= 4 ? "idle" : score >= 1 ? "wow" : "dizzy"} />
          <p className={styles.verdict}>{verdictLine(score)}</p>
        </div>

        {stats && !isReplay && (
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
        {isReplay && <p className={styles.replayNote}>Replays don’t change your original score or streak.</p>}
      </section>

      <section className={styles.side}>
        <ol className={styles.rounds}>
          {game.rounds.map((r, i) => {
            const pts = pointsFor(r);
            const round = challenge.rounds[i];
            return (
              <li key={i} className={styles.round} style={{ animationDelay: `${150 + i * 110}ms` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className={styles.thumb}
                  src={round.thumb}
                  alt={`Satellite view of ${r.reveal?.name ?? "the city"}`}
                  width={84}
                  height={84}
                  loading="lazy"
                />
                <div className={styles.roundText}>
                  <p className="eyebrow">{difficultyLabel(round.difficulty)}</p>
                  <p className={styles.roundCity}>{r.reveal?.name ?? "—"}</p>
                  <p className={styles.roundCountry}>{r.reveal?.country}</p>
                </div>
                <div className={styles.roundPts}>
                  <Pips points={pts} />
                  <span className="num">{pts}/{VIEWS_PER_ROUND}</span>
                </div>
              </li>
            );
          })}
        </ol>
        <ResultsMap game={game} />
        <p className={styles.attribution}>
          Imagery:{" "}
          {MAPTILER_KEY && (
            <>
              <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noreferrer">
                © MapTiler
              </a>
              {" · "}
            </>
          )}
          <a href={IMAGERY_CREDIT_HREF} target="_blank" rel="noreferrer">
            {IMAGERY_CREDIT}
          </a>
        </p>

        <ShareCard game={game} difficulties={difficulties} />

        <div className={styles.footer}>
          {isToday && !isReplay && (
            <p className={styles.next}>
              {newDay ? (
                <button type="button" className={styles.linkButton} onClick={onNewDay}>
                  A new puzzle is ready →
                </button>
              ) : (
                <>
                  <span className="eyebrow">Next puzzle in</span> <Countdown onElapsed={() => setNewDay(true)} />
                </>
              )}
            </p>
          )}
          <div className={styles.links}>
            {!isToday && (
              <Link href="/" className={styles.textLink}>
                Today’s puzzle
              </Link>
            )}
            <Link href="/archive" className={styles.textLink}>
              Play past puzzles
            </Link>
            {canReplay && (
              <button type="button" className={styles.textLink} onClick={onReplay}>
                {isReplay ? "Replay again" : "Replay this one"}
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

const noopSubscribe = () => () => {};

/** Fallback for browsers or frames where the async clipboard API is blocked. */
function legacyCopy(value: string): boolean {
  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

function Pips({ points }: { points: number }) {
  return (
    <span className={styles.pips} aria-hidden>
      {Array.from({ length: VIEWS_PER_ROUND }, (_, i) => (
        <i key={i} className={i < points ? styles.pipOn : ""} />
      ))}
    </span>
  );
}

function ShareCard({ game, difficulties }: { game: GameRecord; difficulties: PublicChallenge["rounds"][number]["difficulty"][] }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const canShare = useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );

  // Link to this puzzle's own page, so a friend who opens it tomorrow still gets the same three cities.
  const text = () => shareText(game, difficulties, `${SITE_URL}/play/${game.number}`);

  const copy = async () => {
    event("share", { method: "copy" });
    const value = text();
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus(legacyCopy(value) ? "copied" : "failed");
    }
    window.setTimeout(() => setStatus("idle"), 2400);
  };

  const share = async () => {
    event("share", { method: "share" });
    try {
      await navigator.share({ text: text() });
    } catch {
      // Dismissed share sheets reject; nothing to do.
    }
  };

  return (
    <div className={styles.share}>
      <div className={styles.card} aria-label="Shareable result preview">
        <div className={styles.cardHead}>
          <span className={styles.cardMark}>birdbrain</span>
          <span className="num">No. {formatNumber(game.number)}</span>
        </div>
        {game.rounds.map((r, i) => (
          <div key={i} className={styles.cardRow}>
            <span>{difficultyLabel(difficulties[i])}</span>
            <Pips points={pointsFor(r)} />
          </div>
        ))}
        <div className={styles.cardTotal}>
          <span className="eyebrow">Total</span>
          <span className="num">
            {totalScore(game)}/{MAX_SCORE}
          </span>
        </div>
      </div>
      <div className={styles.shareActions}>
        <button type="button" className={styles.copy} onClick={copy}>
          {status === "copied" ? "Copied" : status === "failed" ? "Couldn’t copy" : "Copy result"}
        </button>
        {canShare && (
          <button type="button" className={styles.shareBtn} onClick={share}>
            Share…
          </button>
        )}
      </div>
      <p className={styles.shareNote} aria-live="polite">
        {status === "copied" ? "No city names, so nothing gets spoiled for your friends." : "No spoilers, just your squares."}
      </p>
    </div>
  );
}
