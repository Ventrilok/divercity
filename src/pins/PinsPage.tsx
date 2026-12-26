import { useState, type ReactNode, type RefObject } from "react";
import type { Pin } from "../data/pin-row";
import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import { MyDeletions, type MyDeletionsProps } from "./MyDeletions";
import { DepthFilter } from "./DepthFilter";
import { PinExport } from "./PinExport";
import { PinSort, type PinSortProps } from "./PinSort";
import { PlaceFilters } from "./PlaceFilters";
import { type PlaceLake, type PlaceSite } from "./place-filter";
import { SeenFilter } from "./SeenFilter";
import { PinsTable } from "./PinsTable";
import { PinTypeFilter, type PinTypeFilterProps } from "./PinTypeFilter";
import { pressedOrder, sortPins, type PinSorting } from "./sort-pins";
import type { PinsLoad } from "./usePins";
import type { PinsBoard } from "./usePinsPanel";
import type { SightingOf } from "./useSightings";
import { useListFilters } from "./useListFilters";
import "./pins-page.css";

type Props = {
  load: PinsLoad;
  visiblePins: readonly Pin[];
  filter: PinTypeFilterProps;
  sightings: PinsBoard["sightings"];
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
  sightingOf: SightingOf | null;
};

function PinsPageBody({ load, pins, sort, sightingOf, onRetry, seeOnMap }: BodyProps) {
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
  return <PinsTable pins={pins} sort={sort} sightingOf={sightingOf} seeOnMap={seeOnMap} />;
}

function PinsPageHead({ load, heading, onAdd }: Pick<Props, "load" | "heading" | "onAdd">) {
  return (
    <div className="pins-page-head">
      <div>
        <h2 ref={heading} tabIndex={-1}>
          {text.screens.titles.pins}
        </h2>
        {/* Counted once the pins are read: « 0 épingle » would be wrong while loading or after a failure. */}
        {load.status === "loaded" && (
          <p className="pins-page-summary">
            {text.pinsPage.summary(text.map.title, load.pins.length)}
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
  );
}

/** Every pin in a table, filtered by type, lake, site, sightings and depth and sorted as the diver chooses. */
export function PinsPage(props: Props) {
  const { load, visiblePins, filter, sightings, myDeletions } = props;
  const [sorting, setSorting] = useState<PinSorting>({ order: "updated", reversed: false });
  const all = load.status === "loaded" ? load.pins : [];
  // Not read, the sightings are left out rather than told as « Jamais revue ».
  const sightingOf = all.some((pin) => sightings.of(pin).badge) ? sightings.of : null;
  const sort: PinSortProps = {
    orders: sightingOf ? ["updated", "name", "depth", "seen"] : ["updated", "name", "depth"],
    sorting,
    onPress: (order) => setSorting(pressedOrder(sorting, order)),
  };
  const { shown, typed, place, seen, depth } = useListFilters(all, visiblePins, props);
  return (
    <main className="pins-page">
      <PinsPageHead {...props} />
      <div className="pins-page-tools">
        <PinTypeFilter {...filter} allPins={typed} />
        <PlaceFilters {...place} />
        {sightingOf && <SeenFilter {...seen} />}
        <DepthFilter {...depth} />
        <PinSort {...sort} />
      </div>
      <PinsPageBody
        {...props}
        pins={sortPins(shown, sorting, (pin) => sightings.of(pin).lastSeenAt)}
        sort={sort}
        sightingOf={sightingOf}
      />
      {load.status === "loaded" && (
        <div className="pins-page-foot">
          <PinExport pins={shown} />
          <MyDeletions {...myDeletions} />
        </div>
      )}
    </main>
  );
}
