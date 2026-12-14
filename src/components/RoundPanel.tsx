"use client";

import { useEffect, useRef, useState } from "react";
import type { Difficulty } from "@/lib/types";
import { VIEWS_PER_ROUND, difficultyLabel, pointsAvailable, pointsFor, type GuessEntry, type RoundProgress } from "@/lib/progress";
import { NEXT_DOOR_KM, PROXIMITY_WORD, proximity } from "@/lib/geo";
import Compass from "./Compass";
import styles from "./RoundPanel.module.css";

export interface Feedback {
  tone: "warn" | "miss" | "warm" | "error";
  text: string;
}

interface Props {
  roundIndex: number;
  difficulty: Difficulty;
  progress: RoundProgress;
  pending: boolean;
  feedback: Feedback | null;
  onGuess: (guess: string) => void;
  onPass: () => void;
  onOpenClue: () => void;
  onNext: () => void;
  isLast: boolean;
}

export default function RoundPanel(props: Props) {
  return props.progress.status === "playing" ? <Guessing {...props} /> : <Result {...props} />;
}

function Guessing({ roundIndex, difficulty, progress, pending, feedback, onGuess, onPass, onOpenClue }: Props) {
  const [value, setValue] = useState("");
  const [shake, setShake] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const attempts = progress.guesses.length;
  const worth = pointsAvailable(progress);
  const located = progress.guesses.some((g) => g.direction);

  // Clear the field after each counted guess; nudge it on a rejected one.
  // (State adjusted during render, per React's "storing information from previous renders".)
  const [seenAttempts, setSeenAttempts] = useState(attempts);
  if (seenAttempts !== attempts) {
    setSeenAttempts(attempts);
    setValue("");
  }
  const [seenFeedback, setSeenFeedback] = useState(feedback);
  if (seenFeedback !== feedback) {
    setSeenFeedback(feedback);
    if (feedback && (feedback.tone === "warn" || feedback.tone === "error")) setShake((s) => s + 1);
  }

  useEffect(() => {
    // On touch devices, don't pop the keyboard over the image unprompted.
    if (attempts > 0 || window.matchMedia("(pointer: fine)").matches) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [attempts]);

  return (
    <div className={styles.panel}>
      <div className={styles.headline}>
        <p className={`eyebrow ${styles.kicker}`}>
          <span>
            City {roundIndex + 1} · {difficultyLabel(difficulty)}
          </span>
          <span className={styles.worth} aria-label={`Worth ${worth} points`}>
            <Pips filled={worth} /> {worth} pt{worth === 1 ? "" : "s"}
          </span>
        </p>
        <h1 className={styles.prompt}>{PROMPTS[Math.min(attempts, PROMPTS.length - 1)]}</h1>
      </div>

      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          onGuess(value);
        }}
      >
        <label htmlFor="guess" className="visually-hidden">
          Your guess
        </label>
        <div key={shake} className={`${styles.field} ${shake ? styles.shake : ""}`}>
          <input
            ref={inputRef}
            id="guess"
            className={styles.input}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Type a city…"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="words"
            spellCheck={false}
            enterKeyHint="go"
            maxLength={80}
            readOnly={pending}
            aria-busy={pending}
            aria-describedby="guess-feedback"
          />
          <button type="submit" className={styles.submit} disabled={pending} aria-label={pending ? "Checking" : undefined}>
            {pending ? <span className={styles.spinner} aria-hidden /> : <>Guess</>}
          </button>
        </div>
      </form>

      <p id="guess-feedback" className={`${styles.feedback} ${feedback ? styles[feedback.tone] : ""}`} aria-live="polite">
        {feedback?.text ??
          (attempts === 0
            ? "Wrong guesses show how far away the city is, and which way."
            : `Correct now for ${worth} point${worth === 1 ? "" : "s"}.`)}
      </p>

      <GuessLog progress={progress} />

      {((progress.hint && !located) || progress.clue) && (
        <div className={styles.hints}>
          {progress.hint && !located && (
            <p className={styles.hint}>
              <span className="eyebrow">Hint</span> Somewhere in <b>{progress.hint}</b>.
            </p>
          )}
          {progress.clue &&
            (progress.clueOpened ? (
              <p className={`${styles.hint} ${styles.clue}`}>
                <span className="eyebrow">Bigger clue</span> {progress.clue}
              </p>
            ) : (
              <button type="button" className={styles.clueButton} onClick={onOpenClue}>
                <span className="eyebrow">Stuck?</span> Show a bigger clue
              </button>
            ))}
        </div>
      )}

      <button type="button" className={styles.pass} onClick={onPass} disabled={pending}>
        {attempts < VIEWS_PER_ROUND - 1 ? "No idea, pull back" : "Give up and reveal"}
        <span aria-hidden> →</span>
      </button>
    </div>
  );
}

const PROMPTS = ["Which city is this?", "Look wider. Which city?", "Last look. Which city?"];

function Pips({ filled }: { filled: number }) {
  return (
    <span className={styles.pips} aria-hidden>
      {Array.from({ length: VIEWS_PER_ROUND }, (_, i) => (
        <i key={i} className={i < filled ? styles.pipOn : undefined} />
      ))}
    </span>
  );
}

/** One row per view: past guesses with their distance and bearing, then the views still to come. */
function GuessLog({ progress }: { progress: RoundProgress }) {
  const attempts = progress.guesses.length;
  return (
    <ol className={styles.log} aria-label="Your guesses">
      {Array.from({ length: VIEWS_PER_ROUND }, (_, i) => {
        const g = progress.guesses[i];
        const pts = VIEWS_PER_ROUND - i;
        if (!g) {
          const now = i === attempts;
          return (
            <li key={i} className={`${styles.row} ${now ? styles.rowNow : styles.rowLater}`}>
              <span className={styles.slot} aria-hidden>
                {i + 1}
              </span>
              <span className={styles.rowMain}>
                <span className={styles.rowName}>{now ? "Your guess" : `View ${i + 1}`}</span>
              </span>
              <span className={`num ${styles.rowPts}`}>
                {pts} pt{pts === 1 ? "" : "s"}
              </span>
            </li>
          );
        }
        return <GuessRow key={i} guess={g} />;
      })}
    </ol>
  );
}

export function GuessRow({ guess: g, compact = false }: { guess: GuessEntry; compact?: boolean }) {
  if (g.kind === "pass") {
    return (
      <li className={`${styles.row} ${styles.rowUsed} ${compact ? styles.rowCompact : ""}`}>
        <Compass size={compact ? 28 : 36} />
        <span className={styles.rowMain}>
          <span className={styles.rowName}>Skipped</span>
          <span className={styles.rowSub}>No guess, no bearing</span>
        </span>
      </li>
    );
  }
  if (g.kind === "correct") {
    return (
      <li className={`${styles.row} ${styles.rowHit} ${compact ? styles.rowCompact : ""}`}>
        <span className={styles.check} aria-hidden>
          ✓
        </span>
        <span className={styles.rowMain}>
          <span className={styles.rowName}>{g.label}</span>
        </span>
      </li>
    );
  }
  const near = g.distanceKm !== undefined ? proximity(g.distanceKm) : undefined;
  return (
    <li className={`${styles.row} ${styles.rowUsed} ${compact ? styles.rowCompact : ""}`}>
      <Compass direction={g.direction} distanceKm={g.distanceKm} proximity={near} size={compact ? 28 : 36} animate={!compact} />
      <span className={styles.rowMain}>
        <span className={styles.rowName}>{g.label}</span>
        <span className={styles.rowSub}>
          {near && <b className={styles[`heat_${near}`]}>{PROXIMITY_WORD[near]}</b>}
          {g.sameCountry && <span>Right country</span>}
        </span>
      </span>
      {g.distanceKm !== undefined && (
        <span className={styles.rowDist}>
          <span className="num">{g.distanceKm === 0 ? `<${NEXT_DOOR_KM}` : g.distanceKm.toLocaleString("en-US")} km</span>
          {g.direction && g.distanceKm > 0 && <span className={styles.rowDir}>{g.direction}</span>}
        </span>
      )}
    </li>
  );
}

function Result({ progress, onNext, isLast }: Props) {
  const solved = progress.status === "solved";
  const pts = pointsFor(progress);
  const reveal = progress.reveal;
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => nextRef.current?.focus({ preventScroll: true }), 50);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className={`${styles.panel} ${styles.result}`}>
      <div className={styles.resultTop}>
        <p className="eyebrow" id="round-result-status">
          {solved ? `Spotted on view ${progress.guesses.length}` : "This one got away"}
        </p>
        <span className={`num ${styles.award} ${solved ? "" : styles.awardZero}`} aria-label={`${pts} points`}>
          +{pts}
        </span>
      </div>

      <h2 className={styles.city} id="round-result-city">
        <span className={styles.cityInner}>{reveal?.name ?? "—"}</span>
      </h2>
      <p className={styles.country} id="round-result-country">{reveal?.country}</p>

      {/* Focus lands here when the round ends, so it carries the answer for screen readers. */}
      <button
        ref={nextRef}
        type="button"
        className={styles.next}
        onClick={onNext}
        aria-describedby="round-result-status round-result-city round-result-country"
      >
        {isLast ? "See your results" : "Next city"} <span aria-hidden>→</span>
      </button>

      {reveal?.insight && (
        <div className={styles.insight}>
          <p className="eyebrow">What you were looking at</p>
          <p className={styles.feature}>{reveal.feature}</p>
          <p className={styles.insightText}>{reveal.insight}</p>
        </div>
      )}

      {progress.guesses.some((g) => g.kind !== "correct") && (
        <div className={styles.trail}>
          <p className="eyebrow">Your trail</p>
          <ol className={styles.log}>
            {progress.guesses.map((g, i) => (
              <GuessRow key={i} guess={g} compact />
            ))}
          </ol>
        </div>
      )}

    </div>
  );
}
