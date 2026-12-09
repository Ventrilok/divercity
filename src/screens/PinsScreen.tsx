import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";
import { PinsPage } from "../pins/PinsPage";
import type { PinsBoard } from "../pins/usePinsPanel";
import { useScreenTitle } from "./useScreenTitle";

export function PinsScreen({ board }: { board: PinsBoard }) {
  useScreenTitle(fr.screens.titles.pins);
  const heading = useRef<HTMLHeadingElement>(null);
  // A screen reader starts reading the new screen at its title.
  useEffect(() => heading.current?.focus(), []);
  const { load, visiblePins, onRetry } = board.panel;
  return (
    <PinsPage
      load={load}
      visiblePins={visiblePins}
      filter={board.filter}
      onRetry={onRetry}
      heading={heading}
    />
  );
}
