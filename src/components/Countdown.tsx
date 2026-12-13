"use client";

import { useEffect, useState } from "react";
import { nextResetAt } from "@/lib/daily";

function format(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, "0")).join(":");
}

/** Live countdown to the next puzzle. Calls onElapsed once when it reaches zero. */
export default function Countdown({ onElapsed }: { onElapsed?: () => void }) {
  const [clock, setClock] = useState<{ target: number; now: number } | null>(null);

  useEffect(() => {
    const target = nextResetAt().getTime();
    const tick = () => setClock({ target, now: Date.now() });
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const remaining = clock === null ? null : clock.target - clock.now;
  const elapsed = remaining !== null && remaining <= 0;

  useEffect(() => {
    if (elapsed) onElapsed?.();
  }, [elapsed, onElapsed]);

  return (
    <time className="num" suppressHydrationWarning>
      {remaining === null ? "--:--:--" : format(remaining)}
    </time>
  );
}
