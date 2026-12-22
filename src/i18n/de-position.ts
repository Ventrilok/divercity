import type { frPosition } from "./fr-position";

// The position of a pin or a site, shown in the format the diver chose and typed in any format.
export const dePosition: typeof frPosition = {
  position: {
    label: "Koordinaten",
    copy: "Koordinaten kopieren",
    copied: "Koordinaten kopiert",
    unknown: "Position nicht erkannt oder ausserhalb der Schweiz.",
    format: {
      label: "Koordinatenformat",
      wgs84: "WGS 84 dezimal",
      dms: "WGS 84 Grad-Minuten-Sekunden",
      lv95: "LV95",
      lv03: "LV03",
    },
  },
};
