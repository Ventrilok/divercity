export type PinIcon =
  "anchor" | "cube" | "bust" | "peak" | "fish" | "flag" | "warning" | "dot" | "plus";

/** Orange of a pin that has no type yet (placing, new). */
export const NEW_PIN_COLOR = "var(--accent)";

/** The ring of a drop. */
export const PIN_RING_COLOR = "var(--pin-ring)";

/** The icon on a drop: dark in the dark theme, where the type colours are light. */
export const PIN_ICON_COLOR = "var(--pin-icon)";

export type PinOutline = { color: string; widthPx: number };

/** The edge of a drop: accent and thick when chosen, except on an accent drop (new pin), where the ring keeps it visible. */
export function pinOutline(dropColor: string, selected: boolean): PinOutline {
  const onAccent = dropColor === NEW_PIN_COLOR;
  return {
    color: selected && !onAccent ? NEW_PIN_COLOR : PIN_RING_COLOR,
    widthPx: selected ? 3 : 2,
  };
}

/** One filled shape per icon, drawn in a 12 x 12 box, to be filled white with the even-odd rule. */
export const PIN_ICON_PATHS: Record<PinIcon, string> = {
  anchor:
    "M6 .5A1.6 1.6 0 0 1 6.9 3.400V4.200H8.600V5.600H6.900V9.500C8.400 9.300 9.300 8.400 9.500 7H8.200L10.100 4.900L12 7H10.900C10.600 9.500 8.700 11.500 6 11.500S1.400 9.500 1.100 7H0L1.900 4.900L3.800 7H2.500C2.700 8.400 3.600 9.300 5.100 9.500V5.600H3.400V4.200H5.100V3.400A1.600 1.600 0 0 1 6 .5Z",
  cube: "M6 .6L10.600 3.200L6 5.800L1.400 3.200ZM1.200 4.100L5.600 6.600V11.400L1.200 8.900ZM10.800 4.100L6.400 6.600V11.400L10.800 8.900Z",
  bust: "M6 .5C7.500 .5 8.300 1.600 8.200 3.100C8.100 4.500 7.500 5.400 7 5.800V6.700C8.800 7 10 7.700 10.200 9H1.800C2 7.700 3.200 7 5 6.700V5.800C4.500 5.400 3.900 4.500 3.800 3.100C3.700 1.600 4.500 .5 6 .5ZM3.200 9.800H8.800V11.500H3.200Z",
  peak: "M.5 10.500L4.500 2.500L6.500 6L7.800 4.200L11.500 10.500Z",
  fish: "M.5 6C2 3.200 5 2.500 7 3.500C8 4 8.500 4.600 8.800 5L11.500 3V9L8.800 7C8.500 7.400 8 8 7 8.500C5 9.500 2 8.800 .5 6ZM3 5.200A.7.7 0 1 0 4.400 5.200A.7.7 0 1 0 3 5.200Z",
  flag: "M2 .5H3.500V1H10.500L8.500 3.500L10.500 6H3.500V11.500H2Z",
  warning:
    "M6 .8L11.500 10.800H.5ZM5.400 4.300L5.600 7.600H6.400L6.600 4.300ZM6 8.300A.7.7 0 1 1 6 9.700A.7.7 0 0 1 6 8.300Z",
  dot: "M6 2A4 4 0 1 0 6 10A4 4 0 0 0 6 2Z",
  plus: "M5 1.500H7V5H10.500V7H7V10.500H5V7H1.500V5H5Z",
};
