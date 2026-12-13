import type { Difficulty } from "@/lib/types";
import { MAX_SCORE, difficultyLabel, pointsFor, totalScore, type GameRecord } from "@/lib/progress";
import Pigeon from "./Pigeon";
import styles from "./RoundTrack.module.css";

/** The day's "flight": three stops, a pigeon at the current one, and the running score. */
export default function RoundTrack({
  game,
  difficulties,
  current,
  isToday = true,
}: {
  game: GameRecord;
  difficulties: Difficulty[];
  current: number;
  isToday?: boolean;
}) {
  return (
    <div className={styles.track}>
      <div className={styles.route}>
      <p className={`eyebrow ${styles.flight}`}>{isToday ? "Today’s flight" : "Archive flight"}</p>
      <ol className={styles.steps} aria-label="Today’s cities">
        {game.rounds.map((r, i) => {
          const state = r.status === "solved" ? "done" : r.status === "missed" ? "missed" : i === current ? "current" : "todo";
          return (
            <li key={i} className={styles[state]} aria-current={i === current ? "step" : undefined}>
              {i === current && <Pigeon size={26} bob className={styles.marker} />}
              <span className={`num ${styles.index}`}>{String(i + 1).padStart(2, "0")}</span>
              <span className={styles.label}>{difficultyLabel(difficulties[i])}</span>
              <span className={`num ${styles.pts}`}>
                {r.status === "playing" ? "" : r.status === "solved" ? `+${pointsFor(r)}` : "0"}
              </span>
            </li>
          );
        })}
      </ol>
      </div>
      <div className={styles.total} aria-label={`Score ${totalScore(game)} of ${MAX_SCORE}`}>
        <span className="eyebrow">Score</span>
        <span className={`num ${styles.totalNum}`}>
          <b key={totalScore(game)}>{totalScore(game)}</b>/{MAX_SCORE}
        </span>
      </div>
    </div>
  );
}
