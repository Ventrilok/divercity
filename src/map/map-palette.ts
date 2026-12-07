import { useMemo, useSyncExternalStore } from "react";

/** A blue of the lake and the depth where its band starts (negative, in metres). */
export type WaterBand = { topM: number; colour: string };

/** The colours MapLibre draws with. It cannot read CSS variables, so they are read from the interface tokens. */
export type MapPalette = {
  /** Dark draws the grey national map in negative, so land is dark around the lake. */
  scheme: "light" | "dark";
  /** Deepest band first. */
  water: readonly WaterBand[];
  isobath: string;
  isobathOnPhoto: string;
  /** The national map is not drawn dark: its contours keep the light theme's blue on a white halo. */
  isobathNational: string;
  isobathNationalHalo: string;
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

export function readMapPalette(
  token: (name: string) => string,
  scheme: MapPalette["scheme"],
): MapPalette {
  return {
    scheme,
    water: WATER_BANDS.map(([topM, name]) => ({ topM, colour: token(name) })),
    isobath: token("--isobath"),
    isobathOnPhoto: token("--isobath-photo"),
    isobathNational: token("--isobath-national"),
    isobathNationalHalo: token("--isobath-national-halo"),
    surface: token("--surface"),
    accent: token("--accent"),
  };
}

/** A token as the page's current theme sets it. */
function pageToken(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// The page's theme, as the theme switch sets it on the root element.
function watchTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

function pageScheme(): MapPalette["scheme"] {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

/** The palette of the page's theme, read again each time the theme changes. */
export function useMapPalette(): MapPalette {
  const scheme = useSyncExternalStore(watchTheme, pageScheme);
  return useMemo(() => readMapPalette(pageToken, scheme), [scheme]);
}
