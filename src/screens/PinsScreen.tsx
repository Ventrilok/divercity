import { useEffect, useRef } from "react";
import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { SCREEN_PATHS } from "../lib/routes";
import { Link } from "../links/Link";
import { navigate } from "../links/useScreen";
import { PinsPage } from "../pins/PinsPage";
import type { PinsBoard } from "../pins/usePinsPanel";
import { Icon } from "../ui/Icon";
import { useScreenTitle } from "./useScreenTitle";

export function PinsScreen({ board }: { board: PinsBoard }) {
  useScreenTitle(fr.screens.titles.pins);
  const heading = useRef<HTMLHeadingElement>(null);
  // A screen reader starts reading the new screen at its title.
  useEffect(() => heading.current?.focus(), []);
  const { load, visiblePins, selectPin: onSelect } = board;
  const { add } = board;
  // Chosen here, the pin opens on the map as a pin opened from the list does.
  const seeOnMap = (pin: Pin) => (
    <Link
      href={`${SCREEN_PATHS.map}?pin=${pin.id}`}
      aria-label={fr.pinsPage.seeOnMapNamed(pin.name)}
      onNavigate={() => onSelect(pin)}
    >
      <Icon name="map" />
      {fr.pinsPage.seeOnMap}
    </Link>
  );
  return (
    <PinsPage
      load={load}
      visiblePins={visiblePins}
      filter={board.filter}
      onRetry={board.retry}
      heading={heading}
      seeOnMap={seeOnMap}
      siteId={board.siteId}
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
