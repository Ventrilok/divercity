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
  menu: ["M3 5h14M3 10h14M3 15h14"],
  plus: ["M10 4v12M4 10h12"],
  compass: ["M10 2.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 1 0 0-15z", "M13 7l-2 4-4 2 2-4z"],
  history: ["M3 10a7 7 0 1 0 2-5", "M3 3v3h3", "M10 6v4l3 2"],
  warning: ["M10 3 2 17h16z", "M10 8v4", "M10 14.5h.01"],
  person: ["M10 9a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7z", "M3 18c.6-3.5 3.5-5.5 7-5.5s6.4 2 7 5.5"],
  map: ["M2 5l5-2 6 2 5-2v12l-5 2-6-2-5 2z", "M7 3v12", "M13 5v12"],
  list: ["M7 5h10M7 10h10M7 15h10M3 5h.01M3 10h.01M3 15h.01"],
  help: [
    "M10 2.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 1 0 0-15z",
    "M7.8 7.5a2.3 2.3 0 0 1 4.4.8c0 1.6-2.2 2-2.2 3.2",
    "M10 14.2h.01",
  ],
  place: [
    "M10 18s6-5.2 6-10a6 6 0 0 0-12 0c0 4.8 6 10 6 10z",
    "M10 6a2 2 0 1 0 0 4a2 2 0 1 0 0-4z",
  ],
  collapse: ["M12 5l-5 5 5 5", "M16 4v12"],
  expand: ["M8 5l5 5-5 5", "M4 4v12"],
} as const;

export type IconName = keyof typeof ICON_PATHS;
