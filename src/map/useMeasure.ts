import { useEffect, useRef, useState } from "react";
import type { Wgs84 } from "../lib/coords";
import { alongBottomM, samplePoints } from "../lib/along-bottom";
import { measureBetween, type Measurement } from "../lib/measure";
import { readBoudryDepth } from "./boudry-depth";
import { addMeasurePoint, type MeasurePoints } from "./measure-points";

export type BottomReading =
  | { status: "reading" }
  | {
      status: "done";
      alongBottomM: number | null;
      fromDepthM: number | null;
      toDepthM: number | null;
    };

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

  useEffect(() => {
    if (!active) return;
    const finishOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("keydown", finishOnEscape);
    return () => window.removeEventListener("keydown", finishOnEscape);
  }, [active]);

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
    const sampled = samplePoints(from, to);
    void Promise.all(sampled.map(readBoudryDepth)).then((depthsM) => {
      if (request.current !== mine) return;
      setBottom({
        status: "done",
        alongBottomM: alongBottomM(sampled, depthsM),
        fromDepthM: depthsM[0] ?? null,
        toDepthM: depthsM[depthsM.length - 1] ?? null,
      });
    });
  };

  return { active, points, measurement, bottom, start: () => setActive(true), finish, add };
}
