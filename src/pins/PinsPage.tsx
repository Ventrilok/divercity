import type { RefObject } from "react";
import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { PinsTable } from "./PinsTable";
import { PinTypeFilter, type PinTypeFilterProps } from "./PinTypeFilter";
import type { PinsLoad } from "./usePins";
import "./pins-page.css";

type Props = {
  load: PinsLoad;
  visiblePins: readonly Pin[];
  filter: PinTypeFilterProps;
  onRetry: () => void;
  /** The screen focuses the title on arrival. */
  heading: RefObject<HTMLHeadingElement | null>;
};

type BodyProps = { load: PinsLoad; pins: readonly Pin[]; onRetry: () => void };

function PinsPageBody({ load, pins, onRetry }: BodyProps) {
  if (load.status === "loading") return <p>{fr.pins.loading}</p>;
  if (load.status === "failed") {
    return (
      <>
        <p>{fr.pins.loadFailed}</p>
        <button type="button" className="button-secondary" onClick={onRetry}>
          {fr.pins.retry}
        </button>
      </>
    );
  }
  if (load.pins.length === 0) return <p>{fr.pins.empty}</p>;
  if (pins.length === 0) return <p>{fr.pins.noMatch}</p>;
  return <PinsTable pins={pins} />;
}

/** Every pin of the site in a table, filtered by type. */
export function PinsPage({ load, visiblePins, filter, onRetry, heading }: Props) {
  const all = load.status === "loaded" ? load.pins : [];
  const measured = all.filter((pin) => pin.depthSource === "measured").length;
  return (
    <main className="pins-page">
      <h2 ref={heading} tabIndex={-1}>
        {fr.screens.titles.pins}
      </h2>
      <p className="pins-page-summary">{fr.pinsPage.summary(fr.site.name, all.length, measured)}</p>
      <div className="pins-page-tools">
        <PinTypeFilter {...filter} />
      </div>
      <PinsPageBody load={load} pins={visiblePins} onRetry={onRetry} />
    </main>
  );
}
