import { Layer, Marker, Source } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import type { MeasurePoints } from "./measure-points";
import { useMapPalette } from "./map-palette";
import { measureCasingPaint, measureLinePaint } from "./measure-layers";
import "./measure.css";

const NO_POINTER = { pointerEvents: "none" } as const;

const lineBetween = (from: Wgs84, to: Wgs84) => ({
  type: "Feature" as const,
  properties: {},
  geometry: {
    type: "LineString" as const,
    coordinates: [
      [from.lon, from.lat],
      [to.lon, to.lat],
    ],
  },
});

/** The measured line, edged so it shows on the dark lake and on the light map, and its two ends. */
export function MeasureLine({ points }: { points: MeasurePoints }) {
  const { from, to } = points;
  const palette = useMapPalette();
  // The ends are keyed by role: two taps on one spot must not give two siblings the same key.
  return (
    <>
      {to && (
        <Source id="measure-source" type="geojson" data={lineBetween(from, to)}>
          <Layer id="measure-casing" type="line" paint={measureCasingPaint(palette)} />
          <Layer id="measure-line" type="line" paint={measureLinePaint(palette)} />
        </Source>
      )}
      <Marker key="from" longitude={from.lon} latitude={from.lat} style={NO_POINTER}>
        <span className="measure-point" />
      </Marker>
      {to && (
        <Marker key="to" longitude={to.lon} latitude={to.lat} style={NO_POINTER}>
          <span className="measure-point" />
        </Marker>
      )}
    </>
  );
}
