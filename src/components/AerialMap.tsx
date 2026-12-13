"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { metersAcross, viewportZoom } from "@/lib/geo";
import styles from "./AerialMap.module.css";

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";
const STYLE = "mapbox://styles/mapbox/satellite-v9"; // imagery only: no roads, no labels

/**
 * Imagery delivery.
 * "tiles" (default) draws Mapbox Satellite (the satellite-v9 style) through the
 * Static Tiles API, which works on Mapbox accounts without a payment method.
 * "style" loads the same imagery through the Raster Tiles API, which is included
 * with GL JS map loads but needs a payment method on the Mapbox account.
 * "auto" tries "style" first and switches to "tiles" if raster tiles are refused.
 */
const IMAGERY = (process.env.NEXT_PUBLIC_MAPBOX_IMAGERY ?? "tiles") as "auto" | "style" | "tiles";
const FALLBACK_KEY = "birdbrain:imagery-fallback";

const ATTRIBUTION =
  '<a href="https://www.mapbox.com/about/maps/" target="_blank" rel="noreferrer">© Mapbox</a> ' +
  '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a> ' +
  '<a href="https://www.maxar.com/" target="_blank" rel="noreferrer">© Maxar</a> ' +
  '<a href="https://www.mapbox.com/map-feedback/" target="_blank" rel="noreferrer"><strong>Improve this map</strong></a>';

function staticTilesStyle(): import("mapbox-gl").StyleSpecification {
  return {
    version: 8,
    sources: {
      satellite: {
        type: "raster",
        tiles: [`https://api.mapbox.com/styles/v1/mapbox/satellite-v9/tiles/512/{z}/{x}/{y}@2x?access_token=${TOKEN}`],
        tileSize: 512,
        maxzoom: 22,
        attribution: ATTRIBUTION,
      },
    },
    layers: [{ id: "satellite", type: "raster", source: "satellite" }],
  };
}

function initialMode(): "style" | "tiles" {
  if (IMAGERY !== "auto") return IMAGERY;
  try {
    return window.sessionStorage.getItem(FALLBACK_KEY) ? "tiles" : "style";
  } catch {
    return "style";
  }
}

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
function waitTiles(map: MapboxMap, timeout = 3000) {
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
async function warmAndSettle(map: MapboxMap, width: number, center: [number, number], stages: number[], zoom: number) {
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
  const mapRef = useRef<MapboxMap | null>(null);
  const sceneRef = useRef(sceneKey);
  const target = useRef({ center, zoom, stages });
  const lastZoom = useRef<number | null>(null);
  const widthCb = useRef(onWidthChange);
  const [status, setStatus] = useState<Status>(TOKEN ? "loading" : "missing-token");
  const [covered, setCovered] = useState(true);
  const [moving, setMoving] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    target.current = { center, zoom, stages };
    widthCb.current = onWidthChange;
  });

  // Create the map once (and again on retry).
  useEffect(() => {
    if (!TOKEN || !containerRef.current) return;
    let cancelled = false;
    let observer: ResizeObserver | null = null;
    let raf = 0;

    (async () => {
      let mapboxgl: typeof import("mapbox-gl").default;
      try {
        mapboxgl = (await import("mapbox-gl")).default;
      } catch {
        if (!cancelled) setStatus("error");
        return;
      }
      if (cancelled || !containerRef.current) return;

      const el = containerRef.current;
      const { center: c, zoom: z } = target.current;
      let mode = initialMode();
      const map = new mapboxgl.Map({
        accessToken: TOKEN,
        container: el,
        style: mode === "tiles" ? staticTilesStyle() : STYLE,
        center: c,
        zoom: viewportZoom(z, el.clientWidth),
        interactive: false,
        attributionControl: false,
        projection: "mercator",
        renderWorldCopies: false,
        fadeDuration: 0,
        maxTileCacheSize: 400,
      });
      mapRef.current = map;
      map.addControl(new mapboxgl.AttributionControl({ compact: true }), "bottom-right");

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
      let switched = false;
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
      map.once("load", () => {
        // In "auto" mode a refused-tiles fallback may swap the style; let it settle first.
        window.setTimeout(() => {
          if (!switched) reveal();
        }, 250);
      });

      map.on("error", (e) => {
        const status = (e.error as { status?: number } | undefined)?.status;
        const tileRefused = (status === 403 || status === 429) && "tile" in e;
        if (tileRefused && mode === "style" && IMAGERY === "auto") {
          // Raster Tiles API refused (e.g. a trial account): switch to Static Tiles.
          mode = "tiles";
          switched = true;
          try {
            window.sessionStorage.setItem(FALLBACK_KEY, "1");
          } catch {}
          map.setStyle(staticTilesStyle());
          map.once("style.load", () => reveal());
          return;
        }
        if (status === 401 || (status === 403 && !tileRefused)) setStatus("auth");
        else if (status === 429 && mode === "tiles") setStatus("error");
        else if (!map.loaded()) setStatus("error");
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
          Birdbrain uses Mapbox Satellite. Add a public token to <code>.env.local</code> as{" "}
          <code>NEXT_PUBLIC_MAPBOX_TOKEN</code> and restart the server.
        </p>
      </div>
    );
  }
  return (
    <div className={styles.state}>
      <p className={styles.stateTitle}>{status === "auth" ? "The imagery key was refused." : "The view clouded over."}</p>
      <p className={styles.stateBody}>
        {status === "auth"
          ? "The Mapbox token is invalid or not allowed on this domain."
          : "Satellite imagery didn’t load. Check your connection and try again."}
      </p>
      {status === "error" && (
        <button type="button" className={styles.retry} onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
