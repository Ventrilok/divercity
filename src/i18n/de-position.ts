import type { frPosition } from "./fr-position";

// The position of a pin or a site, always shown in WGS 84 decimal and typed in any format.
export const dePosition: typeof frPosition = {
  position: {
    label: "Koordinaten",
    unknown: "Position nicht erkannt oder ausserhalb der Schweiz.",
  },
};
