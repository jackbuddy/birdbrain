import type { GameRecord } from "@/lib/progress";
import { WORLD_LAND } from "./worldLand";
import styles from "./ResultsMap.module.css";

// Plain longitude/latitude projection, matching scripts/world/build.mjs.
const x = (lng: number) => lng + 180;
const y = (lat: number) => 90 - lat;

/** The day's three cities on a world map, with a dashed line from each wrong guess. */
export default function ResultsMap({ game }: { game: GameRecord }) {
  const cities = game.rounds.map((r, i) => ({ n: i + 1, reveal: r.reveal, guesses: r.guesses }));
  const placed = cities.filter((c) => c.reveal?.at);
  if (placed.length === 0) return null; // games saved before the map existed

  const misses = placed.flatMap((c) =>
    c.guesses.filter((g) => g.kind === "wrong" && g.at).map((g) => ({ from: g.at!, to: c.reveal!.at!, label: g.label })),
  );
  const names = placed.map((c) => c.reveal!.name);
  const label = `World map of today’s cities: ${names.join(", ")}${
    misses.length ? `, with ${misses.length} wrong ${misses.length === 1 ? "guess" : "guesses"} marked` : ""
  }.`;

  return (
    <figure className={styles.figure}>
      <svg className={styles.map} viewBox="0 8 360 142" role="img" aria-label={label}>
        <path className={styles.land} d={WORLD_LAND} />
        {misses.map((m, i) => (
          <g key={i}>
            <line className={styles.miss} x1={x(m.from[1])} y1={y(m.from[0])} x2={x(m.to[1])} y2={y(m.to[0])} />
            <circle className={styles.guess} cx={x(m.from[1])} cy={y(m.from[0])} r={1.6}>
              <title>{m.label}</title>
            </circle>
          </g>
        ))}
        {placed.map((c) => (
          <g key={c.n} transform={`translate(${x(c.reveal!.at![1])} ${y(c.reveal!.at![0])})`}>
            <circle className={styles.city} r={4.2} />
            <text className={styles.num} dy="1.6">
              {c.n}
            </text>
            <title>{c.reveal!.name}</title>
          </g>
        ))}
      </svg>
      {misses.length > 0 && (
        <figcaption className={styles.caption}>
          <i className={styles.keyGuess} aria-hidden="true" /> your wrong guesses
        </figcaption>
      )}
    </figure>
  );
}
