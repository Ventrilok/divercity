import type { LineLayerSpecification } from "maplibre-gl";

/** The accent of the interface. */
export const MEASURE_COLOR = "#FF7A1A";

type LinePaint = NonNullable<LineLayerSpecification["paint"]>;

/** White under the line so it shows on the dark lake and on the light map. */
export const MEASURE_CASING_PAINT: LinePaint = { "line-color": "#ffffff", "line-width": 6 };

/** Dashed accent line, as in the mockup. */
export const MEASURE_LINE_PAINT: LinePaint = {
  "line-color": MEASURE_COLOR,
  "line-width": 3,
  "line-dasharray": [2, 1.5],
};
