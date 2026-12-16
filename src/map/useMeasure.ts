import { useEffect, useRef, useState } from "react";
import type { Wgs84 } from "../lib/coords";
import { alongBottomM, samplePoints } from "../lib/along-bottom";
import { measureBetween, type Measurement } from "../lib/measure";
import { readDepth } from "./lake-depth";
import { addMeasurePoint, type MeasurePoints } from "./measure-points";

export type BottomReading =
  | { status: "reading" }
  | {
      status: "done";
      alongBottomM: number | null;
      fromDepthM: number | null;
      toDepthM: number | null;
    };

/** The depths under both ends and the length along the bottom between them. */
async function bottomBetween(from: Wgs84, to: Wgs84): Promise<BottomReading> {
  const sampled = samplePoints(from, to);
  const depthsM = await Promise.all(sampled.map(readDepth));
  return {
    status: "done",
    alongBottomM: alongBottomM(sampled, depthsM),
    fromDepthM: depthsM[0] ?? null,
    toDepthM: depthsM[depthsM.length - 1] ?? null,
  };
}

/** While a measure is on, Escape ends it. */
function useFinishOnEscape(active: boolean, finish: () => void) {
  useEffect(() => {
    if (!active) return;
    const finishOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("keydown", finishOnEscape);
    return () => window.removeEventListener("keydown", finishOnEscape);
  }, [active]);
}

/** Measure mode of the map: the points tapped, what they measure, and Escape to leave. */
export function useMeasure(placing: boolean) {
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

  // A pin placement that starts takes the map over: the measure ends.
  const [wasPlacing, setWasPlacing] = useState(placing);
  if (placing !== wasPlacing) {
    setWasPlacing(placing);
    if (placing) finish();
  }

  useFinishOnEscape(active, finish);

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
    void bottomBetween(from, to).then((reading) => {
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
