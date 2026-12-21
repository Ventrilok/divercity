import type { Pin } from "../data/pin-row";
import { text } from "../i18n/text";
import { depthText } from "../ui/depth-text";
import { PositionFact } from "../ui/PositionFact";

/** The two boxes of the sheet: the depth with where it comes from, and the position in the format chosen. */
export function PinSheetFacts({ pin }: { pin: Pin }) {
  return (
    <div className="pin-facts">
      <div className="pin-fact">
        <span className="pin-label">{text.pins.depthLabel}</span>
        <span
          className={pin.depthM === null ? "pin-fact-none" : "pin-fact-depth number"}
          data-source={pin.depthSource ?? undefined}
        >
          {depthText(pin)}
        </span>
        {pin.depthM !== null && pin.depthSource && (
          <span className="pin-fact-source">{text.depthSources[pin.depthSource]}</span>
        )}
      </div>
      <PositionFact point={pin.point} />
    </div>
  );
}
