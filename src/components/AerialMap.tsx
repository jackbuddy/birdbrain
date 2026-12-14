"use client";

import { useState, type ReactNode } from "react";
import type { LiveCamera } from "@/lib/types";
import { MAPTILER_KEY } from "@/lib/imagery";
import SatelliteMap from "./SatelliteMap";
import StoredMap from "./StoredMap";
import styles from "./AerialMap.module.css";

interface Props {
  sceneKey: string;
  /** Stored Sentinel-2 views: always present, used whenever live imagery isn't. */
  images: readonly string[];
  widths: readonly number[];
  /** Where to point the live MapTiler camera, if live imagery is configured. */
  camera?: LiveCamera;
  view: number;
  /** Compass direction at the top of the view (90 = east up). The reveal turns back to north. */
  heading?: number;
  reveal?: boolean;
  label: string;
  onWidthChange?: (meters: number) => void;
  onReadyChange?: (ready: boolean) => void;
  children?: ReactNode;
}

/** Where north lies on screen for each heading (the heading is what faces up). */
const NORTH_IS: Record<number, string | undefined> = { 90: "to the left", 180: "at the bottom", 270: "to the right" };

const FALLBACK_KEY = "birdbrain:imagery-fallback";

/** After the answer, the live camera climbs this far past the last view to show the city's setting. */
const REVEAL_CLIMB = 1.6;

function liveBlocked() {
  try {
    return sessionStorage.getItem(FALLBACK_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Sharp live MapTiler imagery when it works; the stored Sentinel-2 images when it doesn't
 * (no key, quota used up, service down, slow network). Once live imagery fails, this tab
 * stays on stored imagery so the player isn't kept waiting on every round.
 */
export default function AerialMap({ camera, images, widths, view, heading = 0, label, children, ...rest }: Props) {
  const [live, setLive] = useState(() => Boolean(camera && MAPTILER_KEY) && !liveBlocked());
  const turn = rest.reveal ? 0 : heading;
  const where = NORTH_IS[turn];
  const fullLabel = where ? `${label}. North is ${where}.` : label;
  const overlay = (
    <>
      {where && (
        <span className={styles.north} aria-hidden title={`North is ${where}`}>
          <svg viewBox="0 0 20 20" width="18" height="18" style={{ transform: `rotate(${-turn}deg)` }}>
            <path d="M10 2 15 13h-10z" fill="currentColor" />
            <path d="M10 13v5" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          <span>N</span>
        </span>
      )}
      {children}
    </>
  );

  if (live && camera) {
    return (
      <SatelliteMap
        {...rest}
        label={fullLabel}
        bearing={turn}
        center={camera.center}
        zoom={rest.reveal ? camera.zooms[2] - REVEAL_CLIMB : camera.zooms[view]}
        stages={camera.zooms}
        onFail={() => {
          try {
            sessionStorage.setItem(FALLBACK_KEY, "1");
          } catch {}
          setLive(false);
        }}
      >
        {overlay}
      </SatelliteMap>
    );
  }
  return (
    <StoredMap {...rest} label={fullLabel} rotation={turn} images={images} widths={widths} view={view}>
      {overlay}
    </StoredMap>
  );
}
