import styles from "./Wordmark.module.css";

/** "birdbrain": both i's are dotted with a cobalt eye. */
export default function Wordmark({ size = "md" }: { size?: "md" | "lg" }) {
  const letters = "birdbrain".split("");
  return (
    <span className={`${styles.mark} ${size === "lg" ? styles.lg : ""}`} aria-label="Birdbrain">
      {letters.map((ch, i) =>
        ch === "i" ? (
          <span key={i} className={styles.i} aria-hidden>
            ı<span className={styles.eye} />
          </span>
        ) : (
          <span key={i} aria-hidden>
            {ch}
          </span>
        ),
      )}
    </span>
  );
}
