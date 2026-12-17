import type { frPosition } from "./fr-position";

// The position of a pin or a site, always shown in WGS 84 decimal and typed in any format.
export const enPosition: typeof frPosition = {
  position: {
    label: "Coordinates",
    unknown: "Position not recognised or outside Switzerland.",
  },
};
