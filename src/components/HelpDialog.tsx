"use client";

import { useEffect, useRef } from "react";
import Pigeon from "./Pigeon";
import Compass from "./Compass";
import styles from "./HelpDialog.module.css";

export default function HelpDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="help-title"
    >
      <div className={styles.body}>
        <div className={styles.kicker}>
          <Pigeon size={44} mood="wow" />
          <p className="eyebrow">How to play</p>
        </div>
        <h2 id="help-title" className={styles.title}>
          Look. Think. Guess.
          <br />
          <em>Pull back.</em>
        </h2>

        <div className={styles.diagram} aria-hidden>
          <span />
          <span />
          <span />
          <i />
        </div>

        <ol className={styles.steps}>
          <li>
            <span className="num">01</span>
            <p>Three cities a day, seen straight down from above: easy, medium, hard.</p>
          </li>
          <li>
            <span className="num">02</span>
            <p>Type the city. Every wrong guess pulls the camera back to show more of its setting, and tells you how far off you were and which way to go.</p>
            <span className={styles.example} aria-label="Example: guessed Madrid, the city is 500 km to the east">
              <Compass direction="E" distanceKm={500} proximity="close" size={30} />
              <b>Madrid</b>
              <span className="num">500 km E</span>
            </span>
          </li>
          <li>
            <span className="num">03</span>
            <p>
              Name it on the first view for <b>3</b> points, the second for <b>2</b>, the third for <b>1</b>. Nine is perfect.
            </p>
          </li>
        </ol>

        <p className={styles.fine}>
          Distances are rounded and the arrow snaps to eight directions, so you still have to think. Skipping gives you a rough area
          instead, and on the last view you can open a bigger clue. Misspelled or unknown names don’t cost a view. When a city comes back
          weeks later, its view is turned; a small N shows which way north is. A new puzzle lands at midnight Pacific.
        </p>

        <button type="button" className={styles.go} onClick={onClose} autoFocus>
          Take off
        </button>
      </div>
    </dialog>
  );
}
