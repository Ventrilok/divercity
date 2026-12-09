/** Line icons drawn for DiverCity on a 20 x 20 grid, stroked in the current text colour. */
export const ICON_PATHS = {
  sun: [
    "M13.5 10a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0Z",
    "M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4",
  ],
  moon: ["M16.5 12.3A7 7 0 1 1 7.7 3.5a5.5 5.5 0 0 0 8.8 8.8Z"],
  globe: [
    "M10 2.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 1 0 0-15z",
    "M2.5 10h15",
    "M10 2.5c-2 2-3 4.6-3 7.5s1 5.5 3 7.5c2-2 3-4.6 3-7.5s-1-5.5-3-7.5",
  ],
  chevronDown: ["M5 8l5 5 5-5"],
} as const;

export type IconName = keyof typeof ICON_PATHS;
