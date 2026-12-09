import { useMemo } from "react";

/** A blue of the lake and the depth where its band starts (negative, in metres). */
export type WaterBand = { topM: number; colour: string };

/** The colours MapLibre draws with. It cannot read CSS variables, so they are read from the interface tokens. */
export type MapPalette = {
  /** Deepest band first. */
  water: readonly WaterBand[];
  isobath: string;
  isobathOnPhoto: string;
  /** Behind label text and under the measure line. */
  surface: string;
  accent: string;
};

// The charter's nine blues spread from 0 to 60 m, as in the mockup; below 60 m the deepest one goes on.
const WATER_BANDS = [
  [-60, "--water-9"],
  [-50, "--water-8"],
  [-40, "--water-7"],
  [-30, "--water-6"],
  [-20, "--water-5"],
  [-15, "--water-4"],
  [-10, "--water-3"],
  [-5, "--water-2"],
  [-0.1, "--water-1"],
] as const;

export function readMapPalette(token: (name: string) => string): MapPalette {
  return {
    water: WATER_BANDS.map(([topM, name]) => ({ topM, colour: token(name) })),
    isobath: token("--isobath"),
    isobathOnPhoto: token("--isobath-photo"),
    surface: token("--surface"),
    accent: token("--accent"),
  };
}

/** A token as the page's current theme sets it. */
function pageToken(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function useMapPalette(): MapPalette {
  return useMemo(() => readMapPalette(pageToken), []);
}
