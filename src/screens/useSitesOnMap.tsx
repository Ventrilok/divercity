import { useState } from "react";
import type { Pin } from "../data/pin-row";
import { text } from "../i18n/text";
import type { Bounds } from "../lib/bounds";
import type { LakeTiles } from "../lib/lake-tiles";
import { SiteMarkers, type MapSite } from "../map/SiteMarkers";
import type { MapFollow } from "../map/useCentreReading";
import type { FarView } from "../map/usePinGroups";
import { PIN_TYPES } from "../pins/pin-types";
import type { PanelContent } from "../pins/PinsPanel";
import type { PinsBoard } from "../pins/usePinsPanel";
import type { SitePanel } from "../sites/useSitePanel";
import { AddMenu } from "../ui/AddMenu";
import { shownPlace } from "./shown-place";
import { sitesWithFacts } from "./site-facts";
import { siteFormContent, siteSheetOf } from "./site-panel-content";
import { siteSheetPlace } from "./site-sheet-place";
import { useSiteView, type SiteView } from "./useSiteView";
import { useWideScreen } from "./useWideScreen";

const NO_PINS: readonly Pin[] = [];

const pinsOf = (board: PinsBoard) => (board.load.status === "loaded" ? board.load.pins : NO_PINS);

/**
 * What follows the map: a pin's point first, else a site's entry. A moved site's entry first slides under the mark.
 */
function followOf(board: PinsBoard, panel: SitePanel): MapFollow | null {
  const pin = board.placing && board.place;
  // A pin that exists is moved: where it stood stays marked.
  if (pin) return { mark: "pin", onMove: pin, origin: board.panel.form?.editor.base?.point };
  const { onFollow, site, state } = panel;
  if (!onFollow) return null;
  const from = state.form?.isNew ? undefined : site?.entry;
  return { mark: "entry", onMove: ({ point }) => onFollow(point), from };
}

/** A pin shown, its sheet or its form, closes the site's sheet: the panel holds one or the other. */
function useCloseOnPin(board: PinsBoard, panel: SitePanel): void {
  const pinShown = board.panel.form !== null || board.panel.sheet !== null;
  const [pinWasShown, setPinWasShown] = useState(pinShown);
  if (pinShown !== pinWasShown) {
    setPinWasShown(pinShown);
    if (pinShown) panel.close();
  }
}

/**
 * « + Ajouter », for a diver and while no form is open: « Une épingle » or « Un site ». The keyboard comes back to it
 * when a new pin's or site's form is given up.
 */
function addButtonOf(board: PinsBoard, view: SiteView, formOpen: boolean) {
  const pin = board.add;
  if (!pin || formOpen) return null;
  const choices = [
    { label: text.add.pin, onChoose: pin.onAdd },
    { label: text.add.site, onChoose: view.add },
  ];
  const onFocused = () => {
    pin.onFocused();
    view.setAddFocus(false);
  };
  return (
    <AddMenu
      choices={choices}
      takeFocus={pin.focusKey !== 0 || view.takeAddFocus}
      onFocused={onFocused}
    />
  );
}

/** What follows the map or stays in sight on it, the sites' labels, « + Ajouter », and what a tap and a measure do. */
function mapPropsOf(
  board: PinsBoard,
  panel: SitePanel,
  view: SiteView,
  { wide, lakes }: { wide: boolean; lakes: readonly LakeTiles[] },
) {
  const formOpen = panel.state.form !== null;
  const chooseSite = (id: string) => {
    if (formOpen || board.panel.form) return board.askToFinish();
    const site = panel.sites.find((candidate) => candidate.id === id);
    if (!site) return;
    view.choose(site);
    // Beside the map, a site chosen opens its whole sheet at once.
    if (wide) panel.toggle();
  };
  const follow = followOf(board, panel);
  return {
    chooseSite,
    follow,
    shown: shownPlace(board.panel, panel),
    siteMarkers: (far: FarView | null, onShare: (site: MapSite) => void) => (
      <SiteMarkers
        sites={sitesWithFacts(panel.sites, pinsOf(board), lakes)}
        onShare={onShare}
        far={far}
        // A new site's form keeps the one that showed before, for « Annuler ».
        chosenId={panel.state.form?.isNew ? null : (panel.site?.id ?? null)}
        inert={follow !== null}
        onSelect={chooseSite}
      />
    ),
    addButton: addButtonOf(board, view, formOpen),
    onMapTap: () => {
      board.deselect();
      panel.close();
    },
    onMeasureStart: () => {
      // Beside the map, the panel leaves it free.
      if (wide) return;
      board.fold();
      panel.fold();
    },
    onMarkerSelect: (id: string) => {
      if (formOpen) return board.askToFinish();
      panel.close();
      // Beside the map, a pin chosen opens its whole sheet at once; below it, its card shows first.
      board.selectMarker(id, { open: wide });
    },
  };
}

/**
 * The sites' labels, « + Ajouter », and the site's card, sheet and form, shown where a pin's show. Choosing a site closes a pin's sheet and a pin shown closes the site's sheet; a form in progress, a
 * pin's or a site's, is never replaced: the diver is asked to finish it first. A tap on the map closes both sheets.
 * `focus` is the pins' request to move the map, or the site's.
 */
export function useSitesOnMap(
  board: PinsBoard,
  panel: SitePanel,
  signedIn: boolean | undefined,
  lakes: readonly LakeTiles[],
) {
  const view = useSiteView(board, panel);
  const wide = useWideScreen();
  useCloseOnPin(board, panel);
  const pins = pinsOf(board);
  const form = siteFormContent(panel, { pins, goTo: view.goTo, onCancel: view.cancel });
  // Every type shown, the page lists as many pins as the link says.
  const onSeePins = () => board.filter.onChange(new Set(PIN_TYPES));
  const sheet = siteSheetOf(panel, { pins, lakes, signedIn, onEdit: panel.edit, onSeePins });
  const place = siteSheetPlace(sheet, wide, { open: panel.state.open, onOpen: panel.toggle });
  const shown =
    form ?? (sheet && place.panelSheet && { title: sheet.site.name, content: place.panelSheet });
  // A pin's form comes first; it cannot open while a site's is open.
  const panelContent: PanelContent | null =
    shown && !board.panel.form
      ? {
          ...shown,
          label: text.sites.panelLabel,
          open: panel.state.open,
          onToggle: panel.toggle,
        }
      : null;
  const { chooseSite, ...mapProps } = mapPropsOf(board, panel, view, { wide, lakes });
  return {
    mapProps,
    /** Shows a site, as a press on its label: from a pin's sheet. */
    chooseSite,
    panel: panelContent,
    card: place.mapCard,
    footCard: place.footCard,
    onClose: place.onClose,
    /** A site's form is open: no pin can be started meanwhile. */
    formOpen: form !== null,
    /** A site chosen in the search. */
    showAround: view.showAround,
    /** Closes the open sheet, as a tap on the map does, and shows the whole lake. */
    showLake: (bounds: Bounds) => {
      mapProps.onMapTap();
      view.showExtent(bounds);
    },
    focus: view.focus ?? board.focus,
    // A pin's request left behind the site's goes with it, or it would move the map next.
    focused: () => {
      board.focused();
      view.clearFocus();
    },
  };
}
