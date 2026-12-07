import type { LineLayerSpecification } from "maplibre-gl";
import type { MapPalette } from "./map-palette";

type LinePaint = NonNullable<LineLayerSpecification["paint"]>;

/** Under the line in the surface colour, so it shows on the dark lake and on the light map. */
export function measureCasingPaint(palette: MapPalette): LinePaint {
  return { "line-color": palette.surface, "line-width": 6 };
}

/** Dashed accent line, as in the mockup. */
export function measureLinePaint(palette: MapPalette): LinePaint {
  return { "line-color": palette.accent, "line-width": 3, "line-dasharray": [2, 1.5] };
}
