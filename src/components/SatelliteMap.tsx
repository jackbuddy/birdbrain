"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Map as MaptilerMap } from "@maptiler/sdk";
import "@maptiler/sdk/dist/maptiler-sdk.css";
import { metersAcross, viewportZoom } from "@/lib/geo";
import { MAPTILER_KEY } from "@/lib/imagery";
import Pigeon from "./Pigeon";
import styles from "./AerialMap.module.css";

type Sdk = typeof import("@maptiler/sdk");

let sdkPromise: Promise<Sdk> | null = null;

/** Start downloading the map library early (it is large), so the first view appears sooner. */
export function preloadSatellite(): Promise<Sdk> {
  sdkPromise ??= import("@maptiler/sdk").catch((err) => {
    sdkPromise = null;
    throw err;
  });
  return sdkPromise;
}

interface Props {
  /** Changes when a new city is shown; triggers a fade instead of a pull-back. */
  sceneKey: string;
  center: [number, number];
  /** Zoom calibrated for a 640px-wide viewport; scaled to the real size here. */
  zoom: number;
  /** All three zooms of this city, tightest first. */
  stages: readonly number[];
  /** Compass direction at the top of the view (MapLibre bearing). */
  bearing?: number;
  reveal?: boolean;
  label: string;
  onWidthChange?: (meters: number) => void;
  onReadyChange?: (ready: boolean) => void;
  /** MapTiler is unavailable (no key, refused, over quota, offline or too slow). */
  onFail: () => void;
  children?: ReactNode;
}

/** Resolve once the current view's tiles are in, or after `timeout` ms. */
function waitTiles(map: MaptilerMap, timeout: number) {
  return new Promise<boolean>((resolve) => {
    const started = performance.now();
    const id = window.setInterval(() => {
      const elapsed = performance.now() - started;
      // Give the camera change a moment to request its tiles before trusting "loaded".
      if (elapsed > 80 && map.isStyleLoaded() && map.areTilesLoaded()) {
        window.clearInterval(id);
        resolve(true);
      } else if (elapsed > timeout) {
        window.clearInterval(id);
        resolve(false);
      }
    }, 40);
  });
}

/**
 * Load the widest view first (only a handful of tiles), then the starting view. During
 * a pull-back, MapLibre fills the not-yet-loaded sharp tiles with those wider ones, so
 * the edges never show blank, and the player isn't kept waiting for every stage up front.
 */
async function settle(map: MaptilerMap, width: number, center: [number, number], stages: readonly number[], zoom: number, bearing: number) {
  const widest = Math.min(...stages);
  if (widest < zoom - 0.01) {
    map.jumpTo({ center, zoom: viewportZoom(widest, width), bearing });
    await waitTiles(map, 900);
  }
  map.jumpTo({ center, zoom: viewportZoom(zoom, width), bearing });
  return waitTiles(map, 6000);
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Live MapTiler Satellite imagery, with the camera driven by the game. One map (one MapTiler session) per page. */
export default function SatelliteMap({
  sceneKey,
  center,
  zoom,
  stages,
  bearing = 0,
  reveal = false,
  label,
  onWidthChange,
  onReadyChange,
  onFail,
  children,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MaptilerMap | null>(null);
  const sceneRef = useRef(sceneKey);
  const target = useRef({ center, zoom, stages, bearing });
  const lastZoom = useRef<number | null>(null);
  const cbs = useRef({ onWidthChange, onFail });
  const [ready, setReady] = useState(false);
  const [covered, setCovered] = useState(true);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    target.current = { center, zoom, stages, bearing };
    cbs.current = { onWidthChange, onFail };
  });

  useEffect(() => {
    onReadyChange?.(ready);
  }, [ready, onReadyChange]);

  // Create the map once.
  useEffect(() => {
    if (!MAPTILER_KEY || !containerRef.current) {
      cbs.current.onFail();
      return;
    }
    let cancelled = false;
    let failed = false;
    let shown = false;
    let observer: ResizeObserver | null = null;
    let raf = 0;
    const fail = () => {
      if (cancelled || failed) return;
      failed = true;
      cbs.current.onFail();
    };
    // If the first view isn't up in time, don't keep the player staring at a loader.
    const deadline = window.setTimeout(fail, 9000);

    (async () => {
      let sdk: Sdk;
      try {
        sdk = await preloadSatellite();
      } catch {
        fail();
        return;
      }
      if (cancelled || !containerRef.current) return;

      sdk.config.apiKey = MAPTILER_KEY;
      sdk.config.telemetry = false;
      const el = containerRef.current;
      const { center: c, zoom: z } = target.current;
      const map = new sdk.Map({
        container: el,
        // Imagery only: one raster source and nothing else (no roads, labels or hidden layers to wait on).
        style: {
          version: 8,
          sources: {
            satellite: {
              type: "raster",
              url: `https://api.maptiler.com/tiles/satellite-v2/tiles.json?key=${MAPTILER_KEY}`,
              tileSize: 512,
            },
          },
          layers: [{ id: "satellite", type: "raster", source: "satellite" }],
        },
        center: c,
        zoom: viewportZoom(z, el.clientWidth),
        bearing: target.current.bearing,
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
          cbs.current.onWidthChange?.(metersAcross(map.getCenter().lat, map.getZoom(), el.clientWidth));
        });
      };
      map.on("move", report);
      map.on("movestart", () => setMoving(true));
      map.on("moveend", () => setMoving(false));

      map.on("error", (e) => {
        const status = (e.error as { status?: number } | undefined)?.status;
        // Refused key, quota used up, or the service is down: switch to stored imagery.
        // Before the first view is up, any error (offline, blocked) also counts. A stray missing tile later doesn't.
        if (status === 401 || status === 403 || status === 429 || (status !== undefined && status >= 500) || !shown) fail();
      });

      map.once("load", async () => {
        const t = target.current;
        lastZoom.current = t.zoom;
        await settle(map, el.clientWidth, t.center, t.stages, t.zoom, t.bearing);
        if (cancelled || failed) return;
        window.clearTimeout(deadline);
        shown = true;
        setReady(true);
        setCovered(false);
        report();
      });

      observer = new ResizeObserver(() => {
        map.resize();
        const t = target.current;
        map.jumpTo({ center: t.center, zoom: viewportZoom(t.zoom, el.clientWidth), bearing: map.getBearing() });
        report();
      });
      observer.observe(el);
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(deadline);
      cancelAnimationFrame(raf);
      observer?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Respond to camera changes.
  useEffect(() => {
    const map = mapRef.current;
    const el = containerRef.current;
    if (!map || !el || !ready) return;
    const reduced = prefersReducedMotion();

    if (sceneRef.current !== sceneKey) {
      // New city: fade to paper, cut, wait for sharp tiles, fade back.
      sceneRef.current = sceneKey;
      setCovered(true);
      let live = true;
      const t = window.setTimeout(
        async () => {
          lastZoom.current = zoom;
          await settle(map, el.clientWidth, center, stages, zoom, bearing);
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
    const z = viewportZoom(zoom, el.clientWidth);
    if (reduced) {
      map.jumpTo({ center, zoom: z, bearing });
      return;
    }
    map.easeTo({ center, zoom: z, bearing, duration: reveal ? 2600 : 2000, easing: easeInOutCubic, essential: true });
  }, [sceneKey, center, zoom, stages, bearing, reveal, ready]);

  return (
    <figure className={styles.frame} aria-label={label} role="img">
      <div ref={containerRef} className={styles.map} />
      <div className={`${styles.lens} ${moving ? styles.lensActive : ""}`} aria-hidden />
      <div className={`${styles.cover} ${covered && ready ? styles.coverOn : ""}`} aria-hidden />
      <div className={styles.corners} aria-hidden>
        <span />
        <span />
        <span />
        <span />
      </div>
      {ready && children}
      {!ready && (
        <div className={styles.state}>
          <Pigeon size={64} bob />
          <p className="eyebrow">Climbing to altitude…</p>
        </div>
      )}
    </figure>
  );
}
