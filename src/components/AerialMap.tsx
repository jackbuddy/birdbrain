"use client";

import { useState, type ReactNode } from "react";
import type { LiveCamera } from "@/lib/types";
import { MAPTILER_KEY } from "@/lib/imagery";
import SatelliteMap from "./SatelliteMap";
import StoredMap from "./StoredMap";

interface Props {
  sceneKey: string;
  /** Stored Sentinel-2 views: always present, used whenever live imagery isn't. */
  images: readonly string[];
  widths: readonly number[];
  /** Where to point the live MapTiler camera, if live imagery is configured. */
  camera?: LiveCamera;
  view: number;
  reveal?: boolean;
  label: string;
  onWidthChange?: (meters: number) => void;
  onReadyChange?: (ready: boolean) => void;
  children?: ReactNode;
}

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
export default function AerialMap({ camera, images, widths, view, ...rest }: Props) {
  const [live, setLive] = useState(() => Boolean(camera && MAPTILER_KEY) && !liveBlocked());

  if (live && camera) {
    return (
      <SatelliteMap
        {...rest}
        center={camera.center}
        zoom={rest.reveal ? camera.zooms[2] - REVEAL_CLIMB : camera.zooms[view]}
        stages={camera.zooms}
        onFail={() => {
          try {
            sessionStorage.setItem(FALLBACK_KEY, "1");
          } catch {}
          setLive(false);
        }}
      />
    );
  }
  return <StoredMap {...rest} images={images} widths={widths} view={view} />;
}
