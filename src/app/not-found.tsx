import Link from "next/link";
import Wordmark from "@/components/Wordmark";

export default function NotFound() {
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "15vh 24px" }}>
      <Link href="/" style={{ textDecoration: "none" }}>
        <Wordmark />
      </Link>
      <h1 style={{ fontSize: "clamp(36px, 6vw, 56px)", letterSpacing: "-0.04em", lineHeight: 1, margin: "32px 0 12px" }}>
        Nothing down there but clouds.
      </h1>
      <p style={{ color: "var(--ink-soft)", fontSize: 17 }}>
        That page doesn’t exist. <Link href="/">Back to today’s puzzle</Link>.
      </p>
    </main>
  );
}
