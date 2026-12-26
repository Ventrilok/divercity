import type { ReactNode } from "react";
import { text } from "../i18n/text";
import { formatBearingDeg, formatDistanceM } from "../lib/format";
import type { Measurement } from "../lib/measure";
import { depthOrDash } from "./depth-or-dash";
import { BottomIcon, HeadingArrow, SurfaceIcon } from "./MeasureIcons";
import { bearingText } from "./MeasureSentences";
import type { BottomReading } from "./useMeasure";

const READING = "…";

// Hidden from screen readers, as the figures below: `MeasureSentences` tells them the same in full.
export function MeasureEnds({ bottom }: { bottom: BottomReading | null }) {
  const read = bottom?.status === "done" ? bottom : null;
  return (
    <div className="measure-ends" aria-hidden="true">
      <End label={text.measure.departure} depth={read ? depthOrDash(read.fromDepthM) : READING} />
      <span className="measure-path" />
      <End label={text.measure.arrival} depth={read ? depthOrDash(read.toDepthM) : READING} />
    </div>
  );
}

function End({ label, depth }: { label: string; depth: string }) {
  return (
    <div className="measure-end">
      <span className="measure-label">{label}</span>
      <span className="number">{depth}</span>
    </div>
  );
}

function alongBottomValue(bottom: BottomReading | null) {
  if (bottom?.status !== "done") return { value: READING, title: text.measure.alongBottomReading };
  if (bottom.alongBottomM === null)
    return { value: text.measure.unknown, title: text.measure.alongBottomUnknown };
  return { value: formatDistanceM(bottom.alongBottomM) };
}

type FiguresProps = { measurement: Measurement; bottom: BottomReading | null };

export function MeasureFigures({ measurement, bottom }: FiguresProps) {
  return (
    <div className="measure-figures" aria-hidden="true">
      <Figure
        icon={<SurfaceIcon />}
        value={formatDistanceM(measurement.flatM)}
        label={text.measure.surface}
      />
      <Figure icon={<BottomIcon />} {...alongBottomValue(bottom)} label={text.measure.bottom} />
      <Headings measurement={measurement} />
    </div>
  );
}

function Headings({ measurement }: { measurement: Measurement }) {
  const { trueDeg, magneticDeg, returnDeg } = measurement;
  if (trueDeg === null || magneticDeg === null || returnDeg === null)
    return <p className="measure-too-close">{text.measure.tooClose}</p>;
  // « magnétique » is not on the card: the label under the mouse says it.
  const title = bearingText(measurement);
  return (
    <>
      <Figure
        way="out"
        icon={<HeadingArrow trueDeg={trueDeg} />}
        value={formatBearingDeg(magneticDeg)}
        label={text.measure.headingOut}
        title={title}
      />
      <Figure
        way="back"
        icon={<HeadingArrow trueDeg={trueDeg + 180} />}
        value={formatBearingDeg(returnDeg)}
        label={text.measure.headingBack}
        title={title}
      />
    </>
  );
}

type FigureProps = {
  icon: ReactNode;
  value: string;
  label: string;
  title?: string;
  way?: "out" | "back";
};

function Figure({ icon, value, label, title, way }: FigureProps) {
  return (
    <div className="measure-figure" data-way={way} title={title}>
      {icon}
      <div>
        <p className="number">{value}</p>
        <p className="measure-label">{label}</p>
      </div>
    </div>
  );
}
