import type { Difficulty } from "@/lib/types";
import { MAX_SCORE, difficultyLabel, pointsFor, totalScore, type GameRecord } from "@/lib/progress";
import styles from "./RoundTrack.module.css";

/** Progress through the day's three cities, with the running score. */
export default function RoundTrack({
  game,
  difficulties,
  current,
}: {
  game: GameRecord;
  difficulties: Difficulty[];
  current: number;
}) {
  return (
    <div className={styles.track}>
      <ol className={styles.steps} aria-label="Today’s cities">
        {game.rounds.map((r, i) => {
          const state = r.status === "solved" ? "done" : r.status === "missed" ? "missed" : i === current ? "current" : "todo";
          return (
            <li key={i} className={styles[state]} aria-current={i === current ? "step" : undefined}>
              <span className={`num ${styles.index}`}>{String(i + 1).padStart(2, "0")}</span>
              <span className={styles.label}>{difficultyLabel(difficulties[i])}</span>
              <span className={`num ${styles.pts}`}>
                {r.status === "playing" ? "" : r.status === "solved" ? `+${pointsFor(r)}` : "0"}
              </span>
            </li>
          );
        })}
      </ol>
      <div className={styles.total} aria-label={`Score ${totalScore(game)} of ${MAX_SCORE}`}>
        <span className="eyebrow">Score</span>
        <span className={`num ${styles.totalNum}`}>
          <b key={totalScore(game)}>{totalScore(game)}</b>/{MAX_SCORE}
        </span>
      </div>
    </div>
  );
}
