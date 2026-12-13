"use client";

import { useEffect, useRef, useState } from "react";
import type { Difficulty } from "@/lib/types";
import { VIEWS_PER_ROUND, difficultyLabel, pointsAvailable, pointsFor, type RoundProgress } from "@/lib/progress";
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
        <p className="eyebrow">
          City {roundIndex + 1} of 3 · {difficultyLabel(difficulty)}
        </p>
        <h1 className={styles.prompt}>Which city is this?</h1>
      </div>

      <ol className={styles.meter} aria-label={`View ${attempts + 1} of ${VIEWS_PER_ROUND}, worth ${worth} points`}>
        {Array.from({ length: VIEWS_PER_ROUND }, (_, i) => {
          const g = progress.guesses[i];
          const state = g ? "used" : i === attempts ? "now" : "later";
          return (
            <li key={i} className={styles[state]}>
              <span className="num">{VIEWS_PER_ROUND - i} pt{VIEWS_PER_ROUND - i === 1 ? "" : "s"}</span>
              <span className={styles.meterLabel}>{g ? (g.kind === "pass" ? "Skipped" : g.label) : `View ${i + 1}`}</span>
            </li>
          );
        })}
      </ol>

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
          <button type="submit" className={styles.submit} disabled={pending}>
            {pending ? <span className={styles.spinner} aria-label="Checking" /> : <>Guess</>}
          </button>
        </div>
      </form>

      <p id="guess-feedback" className={`${styles.feedback} ${feedback ? styles[feedback.tone] : ""}`} aria-live="polite">
        {feedback?.text ?? (attempts === 0 ? `Worth ${worth} points on this view.` : `Now worth ${worth} point${worth === 1 ? "" : "s"}.`)}
      </p>

      {(progress.hint || progress.clue) && (
        <div className={styles.hints}>
          {progress.hint && (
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
        <p className="eyebrow">{solved ? `Spotted on view ${progress.guesses.length}` : "This one got away"}</p>
        <span className={`num ${styles.award} ${solved ? "" : styles.awardZero}`} aria-label={`${pts} points`}>
          +{pts}
        </span>
      </div>

      <h2 className={styles.city}>
        <span className={styles.cityInner}>{reveal?.name ?? "—"}</span>
      </h2>
      <p className={styles.country}>{reveal?.country}</p>

      {reveal && (
        <div className={styles.insight}>
          <p className="eyebrow">What you were looking at</p>
          <p className={styles.feature}>{reveal.feature}</p>
          <p className={styles.insightText}>{reveal.insight}</p>
        </div>
      )}

      {progress.guesses.some((g) => g.kind === "wrong") && (
        <p className={styles.trail}>
          <span className="eyebrow">Your trail</span>{" "}
          {progress.guesses.map((g, i) => (
            <span key={i} className={g.kind === "correct" ? styles.trailHit : styles.trailMiss}>
              {g.kind === "pass" ? "skip" : g.label}
            </span>
          ))}
        </p>
      )}

      <button ref={nextRef} type="button" className={styles.next} onClick={onNext}>
        {isLast ? "See today’s results" : "Next city"} <span aria-hidden>→</span>
      </button>
    </div>
  );
}
