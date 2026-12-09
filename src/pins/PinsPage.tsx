import { useState, type ReactNode, type RefObject } from "react";
import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { Icon } from "../ui/Icon";
import { MyDeletions, type MyDeletionsProps } from "./MyDeletions";
import { PinExport } from "./PinExport";
import { PinSort } from "./PinSort";
import { PinsTable } from "./PinsTable";
import { PinTypeFilter, type PinTypeFilterProps } from "./PinTypeFilter";
import { sortPins, type PinOrder } from "./sort-pins";
import type { PinsLoad } from "./usePins";
import "./pins-page.css";

type Props = {
  load: PinsLoad;
  visiblePins: readonly Pin[];
  filter: PinTypeFilterProps;
  onRetry: () => void;
  /** The screen focuses the title on arrival. */
  heading: RefObject<HTMLHeadingElement | null>;
  seeOnMap: (pin: Pin) => ReactNode;
  /** `null` unless a signed-in diver can start a placement: it opens the map to place the pin. */
  onAdd: (() => void) | null;
  siteId: string;
  myDeletions: MyDeletionsProps;
};

type BodyProps = Pick<Props, "load" | "onRetry" | "seeOnMap"> & { pins: readonly Pin[] };

function PinsPageBody({ load, pins, onRetry, seeOnMap }: BodyProps) {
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
  return <PinsTable pins={pins} seeOnMap={seeOnMap} />;
}

/** Every pin of the site in a table, filtered by type and sorted as the diver chooses. */
export function PinsPage(props: Props) {
  const { load, visiblePins, filter, heading, onAdd, siteId, myDeletions, ...body } = props;
  const [order, setOrder] = useState<PinOrder>("updated");
  const all = load.status === "loaded" ? load.pins : [];
  const measured = all.filter((pin) => pin.depthSource === "measured").length;
  return (
    <main className="pins-page">
      <div className="pins-page-head">
        <div>
          <h2 ref={heading} tabIndex={-1}>
            {fr.screens.titles.pins}
          </h2>
          {/* Counted once the pins are read: « 0 épingle » would be wrong while loading or after a failure. */}
          {load.status === "loaded" && (
            <p className="pins-page-summary">
              {fr.pinsPage.summary(fr.site.name, all.length, measured)}
            </p>
          )}
        </div>
        {onAdd && (
          <button type="button" className="button-primary pins-page-add" onClick={onAdd}>
            <Icon name="plus" />
            {fr.pins.add}
          </button>
        )}
      </div>
      <div className="pins-page-tools">
        <PinTypeFilter {...filter} />
        <PinSort order={order} onChange={setOrder} />
      </div>
      <PinsPageBody load={load} pins={sortPins(visiblePins, order)} {...body} />
      {load.status === "loaded" && (
        <div className="pins-page-foot">
          <PinExport pins={visiblePins} siteId={siteId} />
          <MyDeletions {...myDeletions} />
        </div>
      )}
    </main>
  );
}
