"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { IMAGERY_CREDIT, IMAGERY_CREDIT_HREF } from "@/lib/imagery";
import Pigeon from "./Pigeon";
import styles from "./AerialMap.module.css";

interface Props {
  /** Changes when a new city is shown; triggers a fade instead of a pull-back. */
  sceneKey: string;
  /** The three stored views of this city, tightest first. All share one centre. */
  images: readonly string[];
  /** Ground distance across each image, in metres. */
  widths: readonly number[];
  /** Which image to show. */
  view: number;
  /** Degrees the view is turned (the compass direction at the top); animates back to 0 on reveal. */
  rotation?: number;
  /** Slower pull-back for the post-answer reveal. */
  reveal?: boolean;
  label: string;
  onWidthChange?: (meters: number) => void;
  onReadyChange?: (ready: boolean) => void;
  children?: ReactNode;
}

type Status = "loading" | "ready" | "error";

interface Shown {
  scene: string;
  view: number;
  /** The view being left during a pull-back. */
  from: number | null;
  phase: "idle" | "start" | "run";
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function loadImage(src: string) {
  return new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // decode() keeps the first frame of a pull-back from stuttering.
      img.decode().then(resolve, () => resolve());
    };
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

/**
 * Shows one of a city's stored satellite images. Moving to a wider view shrinks the
 * current image onto the matching centre of the next one, while the next one shrinks
 * from the same size, so the camera appears to climb. No map service is involved:
 * the images are static files shipped with the site.
 */
export default function StoredMap({
  sceneKey,
  images,
  widths,
  view,
  rotation = 0,
  reveal = false,
  label,
  onWidthChange,
  onReadyChange,
  children,
}: Props) {
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);
  const [covered, setCovered] = useState(true);
  const [shown, setShown] = useState<Shown>({ scene: sceneKey, view, from: null, phase: "idle" });
  const latest = useRef({ view, widths, onWidthChange });

  useEffect(() => {
    latest.current = { view, widths, onWidthChange };
  });

  useEffect(() => {
    onReadyChange?.(status === "ready");
  }, [status, onReadyChange]);

  // A new scene: cover, load all three views, then uncover. Pull-backs never wait on the network.
  useEffect(() => {
    let live = true;
    const reduced = prefersReducedMotion();
    const delay = new Promise((r) => window.setTimeout(r, reduced ? 0 : 300));
    Promise.resolve().then(() => live && setCovered(true));
    Promise.all([Promise.all(images.map(loadImage)), delay])
      .then(() => {
        if (!live) return;
        const { view: v, widths: w, onWidthChange: cb } = latest.current;
        setShown({ scene: sceneKey, view: v, from: null, phase: "idle" });
        cb?.(w[v]);
        setStatus("ready");
        setCovered(false);
      })
      .catch(() => live && setStatus("error"));
    return () => {
      live = false;
    };
    // Only a new scene (or a retry) reloads; view changes animate below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneKey, attempt]);

  // A wider view of the same scene: pull back.
  useEffect(() => {
    if (status !== "ready" || shown.scene !== sceneKey || shown.view === view) return;
    const from = shown.view;
    const to = view;
    const frames: number[] = [];
    const later = (fn: FrameRequestCallback) => frames.push(requestAnimationFrame(fn));
    const cb = latest.current.onWidthChange;

    if (prefersReducedMotion() || to < from) {
      later(() => {
        setShown({ scene: sceneKey, view: to, from: null, phase: "idle" });
        cb?.(widths[to]);
      });
      return () => frames.forEach(cancelAnimationFrame);
    }

    const duration = reveal ? 2600 : 2000;
    const a = Math.log(widths[from]);
    const b = Math.log(widths[to]);
    let started = 0;
    later(() => {
      // Frame 1: mount the new layer at the old scale. Frame 2: release it so CSS animates.
      setShown({ scene: sceneKey, view: to, from, phase: "start" });
      later((now) => {
        setShown((s) => (s.phase === "start" ? { ...s, phase: "run" } : s));
        started = now;
        const tick = (t: number) => {
          const p = Math.min(1, (t - started) / duration);
          cb?.(Math.exp(a + (b - a) * easeInOutCubic(p)));
          if (p < 1) later(tick);
          else setShown((s) => ({ ...s, from: null, phase: "idle" }));
        };
        later(tick);
      });
    });
    return () => frames.forEach(cancelAnimationFrame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, status, sceneKey]);

  const duration = reveal ? 2600 : 2000;
  const moving = shown.from !== null;
  const ratio = moving ? widths[shown.view] / widths[shown.from as number] : 1;
  const running = shown.phase === "run";
  const curve = "cubic-bezier(0.65, 0, 0.35, 1)";

  return (
    <figure className={styles.frame} aria-label={label} role="img">
      {status === "ready" && (
        <div
          className={styles.map}
          style={{
            // While a new city loads, the last one stays as its reveal left it: north up.
            transform: `rotate(${shown.scene === sceneKey ? -rotation : 0}deg)`,
            transition: reveal && shown.scene === sceneKey ? `transform ${duration}ms ${curve}` : "none",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={`${shown.scene}-${shown.view}`}
            className={styles.layer}
            src={images[shown.view]}
            alt=""
            draggable={false}
            style={{
              transform: `scale(${moving && !running ? ratio : 1})`,
              transition: running ? `transform ${duration}ms ${curve}` : "none",
            }}
          />
          {moving && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={`${shown.scene}-${shown.from}-leaving`}
              className={styles.layer}
              src={images[shown.from as number]}
              alt=""
              draggable={false}
              style={{
                transform: `scale(${running ? 1 / ratio : 1})`,
                opacity: running ? 0 : 1,
                transition: running
                  ? `transform ${duration}ms ${curve}, opacity ${Math.round(duration * 0.5)}ms ease ${Math.round(duration * 0.45)}ms`
                  : "none",
              }}
            />
          )}
        </div>
      )}
      <div className={`${styles.lens} ${moving ? styles.lensActive : ""}`} aria-hidden />
      <div className={`${styles.cover} ${covered && status === "ready" ? styles.coverOn : ""}`} aria-hidden />
      <Corners />
      {status === "ready" && children}
      {status === "ready" && (
        <a className={styles.credit} href={IMAGERY_CREDIT_HREF} target="_blank" rel="noreferrer">
          {IMAGERY_CREDIT}
        </a>
      )}
      {status !== "ready" && (
        <MapState
          status={status}
          onRetry={() => {
            setStatus("loading");
            setAttempt((n) => n + 1);
          }}
        />
      )}
    </figure>
  );
}

function Corners() {
  return (
    <div className={styles.corners} aria-hidden>
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}

function MapState({ status, onRetry }: { status: Status; onRetry: () => void }) {
  if (status === "loading") {
    return (
      <div className={styles.state}>
        <Pigeon size={64} bob />
        <p className="eyebrow">Climbing to altitude…</p>
      </div>
    );
  }
  return (
    <div className={styles.state}>
      <Pigeon size={64} mood="dizzy" />
      <p className={styles.stateTitle}>The view clouded over.</p>
      <p className={styles.stateBody}>The satellite image didn’t load. Check your connection and try again.</p>
      <button type="button" className={styles.retry} onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
