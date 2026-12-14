"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { PublicChallenge } from "@/lib/types";
import { ApiError, fetchChallenge, submitGuess } from "@/lib/api";
import { formatNumber, formatPuzzleDate, puzzleDate } from "@/lib/daily";
import { normalizeName } from "@/lib/normalize";
import { COMPASS_WORD, NEXT_DOOR_KM, formatDistance, formatKm, type Compass } from "@/lib/geo";
import { event, guessSample } from "@/lib/analytics";
import {
  applyGuess,
  computeStats,
  currentRoundIndex,
  isComplete,
  newGame,
  openClue,
  pointsFor,
  totalScore,
  viewIndex,
  type GameRecord,
  type GuessEntry,
} from "@/lib/progress";
import { saveGame, updateSaved, useSaved } from "@/lib/storage";
import AerialMap from "./AerialMap";
import { preloadSatellite } from "./SatelliteMap";
import { MAPTILER_KEY } from "@/lib/imagery";
import Header from "./Header";
import HelpDialog from "./HelpDialog";
import RoundPanel, { type Feedback } from "./RoundPanel";
import RoundTrack from "./RoundTrack";
import Completion from "./Completion";
import styles from "./Game.module.css";

type Load =
  | { state: "loading" }
  | { state: "ready"; challenge: PublicChallenge; today: number }
  | { state: "error"; code: string };

export default function Game({ number }: { number?: number }) {
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const { saved, hydrated, storageOk } = useSaved();
  const [helpOpen, setHelpOpen] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const [shownRound, setShownRound] = useState<number | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, setPending] = useState(false);
  const [widthMeters, setWidthMeters] = useState<number | null>(null);
  const [mapReady, setMapReady] = useState(false);

  // Fetch the (large) map library alongside the puzzle, not after it.
  useEffect(() => {
    if (MAPTILER_KEY) preloadSatellite().catch(() => {});
  }, []);

  useEffect(() => {
    let alive = true;
    fetchChallenge(number)
      .then((data) => alive && setLoad({ state: "ready", ...data }))
      .catch((e: unknown) => alive && setLoad({ state: "error", code: e instanceof ApiError ? e.code : "server" }));
    return () => {
      alive = false;
    };
  }, [number, reloadKey]);

  // First visit: the rules open once, until dismissed.
  const helpVisible = helpOpen || (hydrated && !saved.seenHelp);

  const closeHelp = useCallback(() => {
    setHelpOpen(false);
    updateSaved((s) => (s.seenHelp ? s : { ...s, seenHelp: true }));
  }, []);

  const challenge = load.state === "ready" ? load.challenge : null;
  const today = load.state === "ready" ? load.today : null;
  const n = challenge?.number ?? null;

  const stats = useMemo(() => (today ? computeStats(saved.daily, today) : null), [saved.daily, today]);

  const original = n !== null ? saved.daily[n] : undefined;
  const originalDone = !!original && isComplete(original);
  const slot: "daily" | "replays" = replaying ? "replays" : "daily";
  const game: GameRecord | null =
    n === null ? null : slot === "replays" ? (saved.replays[n] ?? newGame(n)) : (original ?? newGame(n));

  const playingIndex = game ? currentRoundIndex(game) : 0;
  const roundIndex = Math.min(shownRound ?? playingIndex, 2);
  const complete = game ? isComplete(game) : false;
  const summaryVisible = !!game && complete && (showSummary || shownRound === null);

  const startReplay = () => {
    if (n === null) return;
    saveGame("replays", newGame(n));
    setReplaying(true);
    setShowSummary(false);
    setShownRound(0);
    setFeedback(null);
  };

  const record = async (attemptBody: { guess?: string; pass?: boolean }) => {
    if (!game || !challenge || pending) return;
    const round = game.rounds[roundIndex];
    if (round.status !== "playing") return;

    const raw = attemptBody.guess?.trim() ?? "";
    if (!attemptBody.pass) {
      const norm = normalizeName(raw);
      if (!norm) {
        setFeedback({ tone: "warn", text: "Type a city name first." });
        return;
      }
      const dup = round.guesses.find((g) => normalizeName(g.label) === norm);
      if (dup) {
        setFeedback({ tone: "warn", text: `You already tried ${dup.label}.` });
        return;
      }
    }

    setPending(true);
    setFeedback(null);
    try {
      const res = await submitGuess({
        n: challenge.number,
        round: roundIndex,
        attempt: round.guesses.length + 1,
        ...attemptBody,
      });
      const v = res.verdict;
      if (v.kind === "unknown") {
        event("unknown_guess", { text: guessSample(raw) });
        setFeedback({ tone: "warn", text: `We don’t recognise “${raw}” as a city. Check the spelling. This one’s free.` });
        return;
      }
      if (v.kind === "country") {
        setFeedback({ tone: "warn", text: `${v.name} is a country. Which city? No view lost.` });
        return;
      }
      if (v.kind === "empty") {
        setFeedback({ tone: "warn", text: "Type a city name first." });
        return;
      }
      if (v.kind === "wrong" && round.guesses.some((g) => g.label === v.name)) {
        setFeedback({ tone: "warn", text: `You already tried ${v.name}.` });
        return;
      }

      let entry: GuessEntry;
      if (v.kind === "correct") {
        entry = { label: res.reveal?.name ?? raw, kind: "correct" };
        setFeedback(null);
      } else if (v.kind === "wrong") {
        entry = { label: v.name, kind: "wrong", sameCountry: v.sameCountry, distanceKm: v.distanceKm, direction: v.direction, at: v.at };
        const last = round.guesses.length + 1 >= 3;
        setFeedback({ tone: "miss", text: missLine(v.name, v.distanceKm, v.direction, v.sameCountry, last) });
      } else {
        entry = { label: "Skipped", kind: "pass" };
        setFeedback({ tone: "miss", text: round.guesses.length + 1 >= 3 ? "Skipped." : "Pulling back…" });
      }

      const next = applyGuess(game, roundIndex, entry, { hint: res.hint, clue: res.clue, reveal: res.reveal }, puzzleDate());
      saveGame(slot, next);
      const archive = today !== null && challenge.number !== today;
      const replay = slot === "replays";
      if (roundIndex === 0 && round.guesses.length === 0) event("game_started", { archive, replay });
      if (next.rounds[roundIndex].status !== "playing") {
        const tier = challenge.rounds[roundIndex].difficulty;
        event("round_finished", { tier, points: pointsFor(next.rounds[roundIndex]), replay });
      }
      if (isComplete(next)) event("day_finished", { score: totalScore(next), archive, replay });
      setShownRound(roundIndex);
    } catch (e) {
      const code = e instanceof ApiError ? e.code : "server";
      setFeedback({
        tone: "error",
        text:
          code === "network"
            ? "Lost the signal, so that guess wasn’t counted. Try again."
            : "Something went wrong on our side, so that guess wasn’t counted. Try again.",
      });
    } finally {
      setPending(false);
    }
  };

  const advance = () => {
    setFeedback(null);
    if (roundIndex >= 2) {
      setShowSummary(true);
      setShownRound(null);
    } else {
      setShownRound(roundIndex + 1);
    }
  };

  const meta = challenge ? (
    <>
      No. {formatNumber(challenge.number)} <span className={styles.dot}>·</span> {formatPuzzleDate(challenge.date)}
      {replaying && <span className={styles.replayTag}>Replay</span>}
    </>
  ) : null;

  const header = (
    <Header meta={meta} streak={hydrated ? stats?.streak : undefined} onHelp={() => setHelpOpen(true)} active="play" />
  );

  if (load.state === "error") {
    return (
      <>
        {header}
        <ErrorState code={load.code} onRetry={() => { setLoad({ state: "loading" }); setReloadKey((k) => k + 1); }} />
        <HelpDialog open={helpVisible} onClose={closeHelp} />
      </>
    );
  }

  if (!challenge || !game || !hydrated) {
    return (
      <>
        {header}
        <main className={styles.main}>
          <div className={styles.stage}>
            <div className={styles.mapCol}>
              <div className={styles.skeleton} />
            </div>
          </div>
        </main>
      </>
    );
  }

  const difficulties = challenge.rounds.map((r) => r.difficulty);

  if (summaryVisible) {
    return (
      <>
        {header}
        <Completion
          game={game}
          challenge={challenge}
          stats={stats}
          isToday={challenge.number === today}
          isReplay={replaying}
          canReplay={originalDone}
          onReplay={startReplay}
          onNewDay={() => { setLoad({ state: "loading" }); setReloadKey((k) => k + 1); }}
        />
        {!storageOk && <StorageNotice />}
        <HelpDialog open={helpVisible} onClose={closeHelp} />
      </>
    );
  }

  const roundData = challenge.rounds[roundIndex];
  const progress = game.rounds[roundIndex];
  const playing = progress.status === "playing";
  const view = viewIndex(progress);
  // After the answer, the reveal pulls back to the widest view.
  const shownView = playing ? view : 2;

  return (
    <>
      {header}
      <main className={styles.main}>
        <div className={styles.stage}>
          <div className={styles.mapCol}>
            <AerialMap
              sceneKey={`${challenge.number}-${roundIndex}`}
              images={roundData.images}
              widths={roundData.widths}
              camera={roundData.camera}
              heading={roundData.heading}
              view={shownView}
              reveal={!playing}
              label={
                playing
                  ? `Satellite view ${view + 1} of 3 of the mystery city`
                  : `Satellite view of ${progress.reveal?.name ?? "the city"}`
              }
              onWidthChange={setWidthMeters}
              onReadyChange={setMapReady}
            >
              <div className={styles.chipTop}>
                <span className="num">{playing ? `View ${view + 1}/3` : "Revealed"}</span>
              </div>
              {widthMeters !== null && (
                <div className={styles.chipBottom}>
                  <span className={styles.scaleBar} aria-hidden />
                  <span className="num">{formatDistance(widthMeters)} across</span>
                </div>
              )}
            </AerialMap>
          </div>

          <div className={styles.panelCol}>
            <RoundTrack game={game} difficulties={difficulties} current={roundIndex} isToday={challenge.number === today} />
            <RoundPanel
              key={`${challenge.number}-${roundIndex}-${replaying}`}
              roundIndex={roundIndex}
              difficulty={roundData.difficulty}
              progress={progress}
              pending={pending || !mapReady}
              feedback={feedback}
              onGuess={(guess) => record({ guess })}
              onPass={() => record({ pass: true })}
              onOpenClue={() => saveGame(slot, openClue(game, roundIndex))}
              onNext={advance}
              isLast={roundIndex === 2}
            />
          </div>
        </div>
      </main>
      {!storageOk && <StorageNotice />}
      <HelpDialog open={helpVisible} onClose={closeHelp} />
    </>
  );
}

/** "Not Lyon. It's 400 km to the north. Pulling back…" */
function missLine(name: string, km: number | undefined, dir: Compass | undefined, sameCountry: boolean, last: boolean) {
  let line = `Not ${name}.`;
  if (km === 0) line += ` So close: it’s within ${NEXT_DOOR_KM} km.`;
  else if (km !== undefined && dir) line += ` It’s ${formatKm(km)} to the ${COMPASS_WORD[dir]}${sameCountry ? ", same country" : ""}.`;
  else if (sameCountry) line += " Right country, though.";
  return last ? line : `${line} Pulling back…`;
}

function ErrorState({ code, onRetry }: { code: string; onRetry: () => void }) {
  const notYet = code === "not_yet";
  const notFound = code === "not_found";
  return (
    <main className={styles.errorMain}>
      <p className="eyebrow">{notYet ? "Too early" : notFound ? "No such puzzle" : "Turbulence"}</p>
      <h1 className={styles.errorTitle}>
        {notYet
          ? "That puzzle hasn’t taken off yet."
          : notFound
            ? "There’s no puzzle with that number."
            : "We couldn’t load the puzzle."}
      </h1>
      <p className={styles.errorBody}>
        {notYet || notFound
          ? "Puzzles unlock one a day at midnight Pacific."
          : "Check your connection and try again. Your progress is saved on this device."}
      </p>
      <div className={styles.errorActions}>
        {!notYet && !notFound && (
          <button type="button" className={styles.primary} onClick={onRetry}>
            Try again
          </button>
        )}
        <Link href="/" className={styles.secondary}>
          Today’s puzzle
        </Link>
        <Link href="/archive" className={styles.secondary}>
          Archive
        </Link>
      </div>
    </main>
  );
}

function StorageNotice() {
  return (
    <p className={styles.storageNotice} role="status">
      This browser isn’t letting us save progress, so today’s game will be forgotten when you leave.
    </p>
  );
}
