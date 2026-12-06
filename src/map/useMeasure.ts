import { useEffect, useState } from "react";
import type { Wgs84 } from "../lib/coords";
import { measureBetween, type Measurement } from "../lib/measure";
import { addMeasurePoint, type MeasurePoints } from "./measure-points";

/** Measure mode of the map: the points tapped, what they measure, and Escape to leave. */
export function useMeasure(placing: boolean) {
  const [active, setActive] = useState(false);
  const [points, setPoints] = useState<MeasurePoints | null>(null);
  const [measurement, setMeasurement] = useState<Measurement | null>(null);

  const finish = () => {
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
    setPoints(next);
    setMeasurement(next.to ? measureBetween(next.from, next.to, new Date()) : null);
  };

  return { active, points, measurement, start: () => setActive(true), finish, add };
}
