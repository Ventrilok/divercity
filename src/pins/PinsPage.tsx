import { useState, type ReactNode, type RefObject } from "react";
import type { Pin } from "../data/pin-row";
import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import { MyDeletions, type MyDeletionsProps } from "./MyDeletions";
import { DepthFilter } from "./DepthFilter";
import { deepestShownM, upToDepth } from "./depth-filter";
import { PinExport } from "./PinExport";
import { PinSort, type PinSortProps } from "./PinSort";
import { PlaceFilters } from "./PlaceFilters";
import { type PlaceLake, type PlaceSite } from "./place-filter";
import { PinsTable } from "./PinsTable";
import { PinTypeFilter, type PinTypeFilterProps } from "./PinTypeFilter";
import { pressedOrder, sortPins, type PinSorting } from "./sort-pins";
import type { PinsLoad } from "./usePins";
import { usePlaceFilter } from "./usePlaceFilter";
import "./pins-page.css";

type Props = {
  load: PinsLoad;
  visiblePins: readonly Pin[];
  filter: PinTypeFilterProps;
  lakes: readonly PlaceLake[];
  sites: readonly PlaceSite[];
  /** The site the address names: the lists start on it and its lake. */
  linkedSiteId: string | null;
  onRetry: () => void;
  /** The screen focuses the title on arrival. */
  heading: RefObject<HTMLHeadingElement | null>;
  seeOnMap: (pin: Pin) => ReactNode;
  /** `null` unless a signed-in diver can start a placement: it opens the map to place the pin. */
  onAdd: (() => void) | null;
  myDeletions: MyDeletionsProps;
};

type BodyProps = Pick<Props, "load" | "onRetry" | "seeOnMap"> & {
  pins: readonly Pin[];
  sort: PinSortProps;
};

function PinsPageBody({ load, pins, sort, onRetry, seeOnMap }: BodyProps) {
  if (load.status === "loading") return <p>{text.pins.loading}</p>;
  if (load.status === "failed") {
    return (
      <>
        <p>{text.pins.loadFailed}</p>
        <button type="button" className="button-secondary" onClick={onRetry}>
          {text.pins.retry}
        </button>
      </>
    );
  }
  if (load.pins.length === 0) return <p>{text.pins.empty}</p>;
  if (pins.length === 0) return <p>{text.pins.noMatch}</p>;
  return <PinsTable pins={pins} sort={sort} seeOnMap={seeOnMap} />;
}

/** Every pin in a table, filtered by type, lake, site and depth and sorted as the diver chooses. */
export function PinsPage(props: Props) {
  const { load, visiblePins, filter, lakes, sites, heading, onAdd, myDeletions, ...rest } = props;
  const { linkedSiteId, ...body } = rest;
  const [sorting, setSorting] = useState<PinSorting>({ order: "updated", reversed: false });
  const sort: PinSortProps = {
    sorting,
    onPress: (order) => setSorting(pressedOrder(sorting, order)),
  };
  const [limitM, setLimitM] = useState<number | null>(null);
  const upTo = upToDepth(visiblePins, limitM);
  const { shown, filters: place } = usePlaceFilter(upTo, lakes, sites, linkedSiteId);
  const all = load.status === "loaded" ? load.pins : [];
  const measured = all.filter((pin) => pin.depthSource === "measured").length;
  return (
    <main className="pins-page">
      <div className="pins-page-head">
        <div>
          <h2 ref={heading} tabIndex={-1}>
            {text.screens.titles.pins}
          </h2>
          {/* Counted once the pins are read: « 0 épingle » would be wrong while loading or after a failure. */}
          {load.status === "loaded" && (
            <p className="pins-page-summary">
              {text.pinsPage.summary(text.map.title, all.length, measured)}
            </p>
          )}
        </div>
        {onAdd && (
          <button type="button" className="button-primary pins-page-add" onClick={onAdd}>
            <Icon name="plus" />
            {text.pins.add}
          </button>
        )}
      </div>
      <div className="pins-page-tools">
        <PinTypeFilter {...filter} />
        <PlaceFilters {...place} />
        <DepthFilter deepestM={deepestShownM(all)} limitM={limitM} onChange={setLimitM} />
        <PinSort {...sort} />
      </div>
      <PinsPageBody load={load} pins={sortPins(shown, sorting)} sort={sort} {...body} />
      {load.status === "loaded" && (
        <div className="pins-page-foot">
          <PinExport pins={shown} />
          <MyDeletions {...myDeletions} />
        </div>
      )}
    </main>
  );
}
