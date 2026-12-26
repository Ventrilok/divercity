import { useEffect, useRef, useState } from "react";
import type { Pin } from "../data/pin-row";
import type { Site } from "../data/site-row";
import { text } from "../i18n/text";
import type { LakeTiles } from "../lib/lake-tiles";
import { SCREEN_PATHS, siteIdIn } from "../lib/routes";
import { Link } from "../links/Link";
import { navigate } from "../links/useScreen";
import { PinsPage } from "../pins/PinsPage";
import type { PinsBoard } from "../pins/usePinsPanel";
import { Icon } from "../ui/Icon";
import { useScreenTitle } from "./useScreenTitle";

type Props = { board: PinsBoard; lakes: readonly LakeTiles[]; sites: readonly Site[] };

export function PinsScreen({ board, lakes, sites }: Props) {
  useScreenTitle(text.screens.titles.pins);
  const heading = useRef<HTMLHeadingElement>(null);
  // A screen reader starts reading the new screen at its title.
  useEffect(() => heading.current?.focus(), []);
  const [linkedSiteId] = useState(() => siteIdIn(window.location.search));
  const { load, visiblePins, selectPin: onSelect } = board;
  const { add } = board;
  // Chosen here, the pin opens on the map as a pin opened from the list does.
  const seeOnMap = (pin: Pin) => (
    <Link
      href={`${SCREEN_PATHS.map}?pin=${pin.id}`}
      aria-label={text.pinsPage.seeOnMapNamed(pin.name)}
      onNavigate={() => onSelect(pin)}
    >
      <Icon name="map" />
      {text.pinsPage.seeOnMap}
    </Link>
  );
  return (
    <PinsPage
      load={load}
      visiblePins={visiblePins}
      filter={board.filter}
      sightings={board.sightings}
      lakes={lakes}
      sites={sites}
      linkedSiteId={linkedSiteId}
      onRetry={board.retry}
      heading={heading}
      seeOnMap={seeOnMap}
      // The restored pin opens on the map, as a pin chosen from the list does.
      myDeletions={{
        ...board.myDeletions,
        onRestore: (pin) => {
          board.myDeletions.onRestore(pin);
          navigate(SCREEN_PATHS.map);
        },
      }}
      onAdd={
        add &&
        (() => {
          add.onAdd();
          navigate(SCREEN_PATHS.map);
        })
      }
    />
  );
}
