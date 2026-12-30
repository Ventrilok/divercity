import { useRef, useState } from "react";
import type { Wgs84 } from "../lib/coords";
import { alongBottomM, samplePoints } from "../lib/along-bottom";
import { measureBetween, type Measurement } from "../lib/measure";
import { readDepth } from "./lake-depth";
import { addMeasurePoint, type MeasurePoints } from "./measure-points";
import { pinDepthAt, type PinDepth } from "./pin-depth";

export type BottomReading =
  | { status: "reading" }
  | {
      status: "done";
      alongBottomM: number | null;
      fromDepthM: number | null;
      toDepthM: number | null;
    };

/**
 * The depths under both ends and the length along the bottom between them. Where the map has no depth, an end on a pin
 * takes the pin's; the length stays unknown, as the bottom between two pins is.
 */
async function bottomBetween(
  from: Wgs84,
  to: Wgs84,
  pins: readonly PinDepth[],
): Promise<BottomReading> {
  const sampled = samplePoints(from, to);
  const depthsM = await Promise.all(sampled.map(readDepth));
  return {
    status: "done",
    alongBottomM: alongBottomM(sampled, depthsM),
    fromDepthM: depthsM[0] ?? pinDepthAt(pins, from),
    toDepthM: depthsM[depthsM.length - 1] ?? pinDepthAt(pins, to),
  };
}

/**
 * Measure mode of the map: the points tapped and what they measure. A pin's placement, or a request to move the map
 * to a pin or a site, takes the map over: `taker` is what holds it, and a measure under way ends with each new one.
 */
export function useMeasure(taker: unknown, pins: readonly PinDepth[]) {
  const [active, setActive] = useState(false);
  const [points, setPoints] = useState<MeasurePoints | null>(null);
  const [measurement, setMeasurement] = useState<Measurement | null>(null);

  const [bottom, setBottom] = useState<BottomReading | null>(null);
  // Counts the measures and their ends. A depth reading takes the number at its start and is dropped if the
  // number moved: a new tap or the end of the mode must not show the old result.
  const request = useRef(0);

  const finish = () => {
    request.current += 1;
    setBottom(null);
    setActive(false);
    setPoints(null);
    setMeasurement(null);
  };

  // While drawing, so what the measure hid is back on the page when the map makes room for it.
  const [lastTaker, setLastTaker] = useState(taker);
  if (taker !== lastTaker) {
    setLastTaker(taker);
    if (taker) finish();
  }

  const add = (point: Wgs84) => {
    const next = addMeasurePoint(points, point);
    request.current += 1;
    setPoints(next);
    setBottom(null);
    setMeasurement(next.to ? measureBetween(next.from, next.to, new Date()) : null);
    if (next.to) readBottom(next.from, next.to);
  };

  const readBottom = (from: Wgs84, to: Wgs84) => {
    const mine = request.current;
    setBottom({ status: "reading" });
    void bottomBetween(from, to, pins).then((reading) => {
      if (request.current === mine) setBottom(reading);
    });
  };

  // A new measure from this point, even when one was under way: « Mesurer depuis ici » never ends the last one.
  const startAt = (point: Wgs84) => {
    finish();
    setPoints({ from: point, to: null });
    setActive(true);
  };

  return {
    active,
    points,
    measurement,
    bottom,
    start: () => setActive(true),
    startAt,
    finish,
    add,
  };
}
