"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Map as MaptilerMap } from "@maptiler/sdk";
import "@maptiler/sdk/dist/maptiler-sdk.css";
import { metersAcross, viewportZoom } from "@/lib/geo";
import { MAPTILER_KEY } from "@/lib/imagery";
import styles from "./AerialMap.module.css";

export type CameraMove = "pull" | "reveal";

interface Props {
  /** Changes when a new city is shown; triggers a crossfade instead of a flight. */
  sceneKey: string;
  center: [number, number];
  /** Zoom calibrated for a 640px-wide viewport; scaled to the real size here. */
  zoom: number;
  move?: CameraMove;
  /** Every zoom this scene may visit; pre-loaded while the view is covered. */
  stages?: number[];
  label: string;
  onWidthChange?: (meters: number) => void;
  onReadyChange?: (ready: boolean) => void;
  children?: ReactNode;
}

type Status = "loading" | "ready" | "error" | "auth" | "missing-token";

/** Resolve once the current view's tiles are in (or after `timeout` ms). */
function waitTiles(map: MaptilerMap, timeout = 3000) {
  return new Promise<void>((resolve) => {
    const started = performance.now();
    const check = () => {
      const elapsed = performance.now() - started;
      // Give the camera change a moment to request its tiles before trusting "loaded".
      if ((elapsed > 150 && map.isStyleLoaded() && map.areTilesLoaded()) || elapsed > timeout) {
        window.clearInterval(id);
        resolve();
      }
    };
    const id = window.setInterval(check, 60);
  });
}

/**
 * Behind the cover, visit every wider stage once so its tiles are cached,
 * then settle on the starting view. Pull-backs then draw from cache instead
 * of showing empty edges mid-flight.
 */
async function warmAndSettle(map: MaptilerMap, width: number, center: [number, number], stages: number[], zoom: number) {
  const wider = [...new Set(stages)].filter((z) => z < zoom - 0.01).sort((a, b) => a - b);
  for (const z of wider) {
    map.jumpTo({ center, zoom: viewportZoom(z, width) });
    await waitTiles(map, 1500);
  }
  map.jumpTo({ center, zoom: viewportZoom(zoom, width) });
  await waitTiles(map);
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function AerialMap({
  sceneKey,
  center,
  zoom,
  move = "pull",
  stages = [],
  label,
  onWidthChange,
  onReadyChange,
  children,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MaptilerMap | null>(null);
  const sceneRef = useRef(sceneKey);
  const target = useRef({ center, zoom, stages });
  const lastZoom = useRef<number | null>(null);
  const widthCb = useRef(onWidthChange);
  const [status, setStatus] = useState<Status>(MAPTILER_KEY ? "loading" : "missing-token");
  const [covered, setCovered] = useState(true);
  const [moving, setMoving] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    target.current = { center, zoom, stages };
    widthCb.current = onWidthChange;
  });

  // Create the map once (and again on retry).
  useEffect(() => {
    if (!MAPTILER_KEY || !containerRef.current) return;
    let cancelled = false;
    let observer: ResizeObserver | null = null;
    let raf = 0;

    (async () => {
      let sdk: typeof import("@maptiler/sdk");
      try {
        sdk = await import("@maptiler/sdk");
      } catch {
        if (!cancelled) setStatus("error");
        return;
      }
      if (cancelled || !containerRef.current) return;

      sdk.config.apiKey = MAPTILER_KEY;
      sdk.config.telemetry = false;
      const el = containerRef.current;
      const { center: c, zoom: z } = target.current;
      const map = new sdk.Map({
        container: el,
        style: sdk.MapStyle.SATELLITE, // imagery only: no roads, no labels
        center: c,
        zoom: viewportZoom(z, el.clientWidth),
        interactive: false,
        navigationControl: false,
        geolocateControl: false,
        terrainControl: false,
        scaleControl: false,
        fullscreenControl: false,
        projectionControl: false,
        projection: "mercator",
        space: false,
        halo: false,
        renderWorldCopies: false,
        fadeDuration: 0,
        maxTileCacheSize: 400,
      });
      mapRef.current = map;

      const report = () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const width = el.clientWidth;
          const m = map.getZoom();
          widthCb.current?.(metersAcross(map.getCenter().lat, m, width));
        });
      };
      map.on("move", report);
      map.on("movestart", () => setMoving(true));
      map.on("moveend", () => setMoving(false));

      let run = 0;
      const reveal = async () => {
        const mine = ++run;
        const t = target.current;
        await warmAndSettle(map, el.clientWidth, t.center, t.stages, t.zoom);
        if (cancelled || mine !== run) return;
        lastZoom.current = t.zoom;
        setStatus("ready");
        setCovered(false);
        report();
      };
      map.once("load", () => reveal());

      map.on("error", (e) => {
        const status = (e.error as { status?: number } | undefined)?.status;
        if (status === 401 || status === 403) setStatus("auth");
        else if (status === 429 || !map.loaded()) setStatus("error");
      });

      observer = new ResizeObserver(() => {
        map.resize();
        const t = target.current;
        map.jumpTo({ center: t.center, zoom: viewportZoom(t.zoom, el.clientWidth) });
        report();
      });
      observer.observe(el);
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      observer?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [attempt]);

  useEffect(() => {
    onReadyChange?.(status === "ready");
  }, [status, onReadyChange]);

  // Respond to camera changes.
  useEffect(() => {
    const map = mapRef.current;
    const el = containerRef.current;
    if (!map || !el || status !== "ready") return;
    const z = viewportZoom(zoom, el.clientWidth);
    const reduced = prefersReducedMotion();

    if (sceneRef.current !== sceneKey) {
      // New city: fade to paper, cut, wait for sharp tiles, fade back.
      sceneRef.current = sceneKey;
      setCovered(true);
      let live = true;
      const t = window.setTimeout(
        async () => {
          lastZoom.current = zoom;
          await warmAndSettle(map, el.clientWidth, center, stages, zoom);
          if (live) setCovered(false);
        },
        reduced ? 0 : 320,
      );
      return () => {
        live = false;
        window.clearTimeout(t);
      };
    }

    if (lastZoom.current === zoom) return;
    lastZoom.current = zoom;
    if (reduced) {
      map.jumpTo({ center, zoom: z });
      return;
    }
    map.easeTo({
      center,
      zoom: z,
      duration: move === "reveal" ? 2600 : 2000,
      easing: easeInOutCubic,
      essential: true,
    });
  }, [sceneKey, center, zoom, move, status, stages]);

  return (
    <figure className={styles.frame} aria-label={label} role="img">
      <div ref={containerRef} className={styles.map} />
      <div className={`${styles.lens} ${moving ? styles.lensActive : ""}`} aria-hidden />
      <div className={`${styles.cover} ${covered && status === "ready" ? styles.coverOn : ""}`} aria-hidden />
      <Corners />
      {status === "ready" && children}
      {status !== "ready" && <MapState status={status} onRetry={() => { setStatus("loading"); setAttempt((a) => a + 1); }} />}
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
        <div className={styles.loader} aria-hidden />
        <p className="eyebrow">Climbing to altitude…</p>
      </div>
    );
  }
  if (status === "missing-token") {
    return (
      <div className={styles.state}>
        <p className={styles.stateTitle}>Imagery isn’t connected yet.</p>
        <p className={styles.stateBody}>
          Birdbrain uses MapTiler Satellite. Add a MapTiler key to <code>.env.local</code> as{" "}
          <code>NEXT_PUBLIC_MAPTILER_KEY</code> and restart the server.
        </p>
      </div>
    );
  }
  return (
    <div className={styles.state}>
      <p className={styles.stateTitle}>{status === "auth" ? "The imagery key was refused." : "The view clouded over."}</p>
      <p className={styles.stateBody}>
        {status === "auth"
          ? "The MapTiler key is invalid or not allowed on this domain."
          : "Satellite imagery didn’t load. Check your connection and try again. If it keeps happening, this month’s free imagery may be used up."}
      </p>
      {status === "error" && (
        <button type="button" className={styles.retry} onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
