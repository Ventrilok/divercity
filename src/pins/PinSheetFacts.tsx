import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { wgs84ToLv95 } from "../lib/coords";
import { formatApproxDepthM, formatDepthM, formatLv95 } from "../lib/format";

/** A depth read from the map is an estimate and says so; a measured one does not. */
export function depthText(pin: Pin): string {
  if (pin.depthM === null) return fr.pins.noDepth;
  return pin.depthSource === "model" ? formatApproxDepthM(pin.depthM) : formatDepthM(pin.depthM);
}

/** The two boxes of the sheet: the depth with where it comes from, and the position. */
export function PinSheetFacts({ pin }: { pin: Pin }) {
  return (
    <div className="pin-facts">
      <div className="pin-fact">
        <span className="pin-label">{fr.pins.depthLabel}</span>
        <span className={pin.depthM === null ? "pin-fact-none" : "pin-fact-depth number"}>
          {depthText(pin)}
        </span>
        {pin.depthM !== null && pin.depthSource && (
          <span className="pin-fact-source">{fr.depthSources[pin.depthSource]}</span>
        )}
      </div>
      <div className="pin-fact">
        <span className="pin-label">{fr.pins.position}</span>
        <span className="pin-fact-position number">{formatLv95(wgs84ToLv95(pin.point))}</span>
      </div>
    </div>
  );
}
