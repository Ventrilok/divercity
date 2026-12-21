import type { frPosition } from "./fr-position";

// The position of a pin or a site, shown in the format the diver chose and typed in any format.
export const enPosition: typeof frPosition = {
  position: {
    label: "Coordinates",
    copy: "Copy the coordinates",
    copied: "Coordinates copied",
    unknown: "Position not recognised or outside Switzerland.",
    format: {
      label: "Coordinate format",
      wgs84: "WGS 84 decimal",
      dms: "WGS 84 degrees-minutes-seconds",
      lv95: "LV95",
      lv03: "LV03",
    },
  },
};
