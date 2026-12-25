import type { Pin } from "../data/pin-row";
import type { PinSighting } from "../ui/pin-sighting";
import { pinMarkers, type MarkerSpec } from "./markers";
import type { Editor, PanelState } from "./panel-state";
import type { FormSites } from "./usePinForm";
import { withChosen } from "./visible-pins";

/** With the name of the pin's site, `null` until the sites are read, and its sightings. */
export type BoardMarker = MarkerSpec & { place: string | null; sighting: PinSighting };

export function markersOf(
  shown: readonly Pin[],
  chosen: Pin | null,
  editor: Editor | null,
  placing: PanelState["placing"],
): MarkerSpec[] {
  const draft = editor && {
    pinId: editor.pinId,
    point: editor.draft.point,
    type: editor.draft.type,
  };
  return pinMarkers(withChosen(shown, chosen), chosen?.id ?? null, draft, placing);
}

export const siteNameOf = ({ sites }: FormSites, siteId: string) =>
  sites.find(({ id }) => id === siteId)?.name ?? null;

export const withDetails = (
  markers: MarkerSpec[],
  sites: FormSites,
  sightingOf: (pin: MarkerSpec) => PinSighting,
): BoardMarker[] =>
  markers.map((marker) => ({
    ...marker,
    place: siteNameOf(sites, marker.siteId),
    sighting: sightingOf(marker),
  }));
