import type { MapRef } from "react-map-gl/maplibre";
import { CARD_CLEARANCE, type MarkerKind } from "./card-clearance";
import { slideToShow, type Box, type Room } from "./slide-to-show";

// The chosen drop; of a site's label, whose name may run out of the map, the dot and the start of the name.
const MARKER_EDGES: Record<MarkerKind, Box> = {
  pin: { left: -22, top: -44, right: 22, bottom: 0 },
  site: { left: -10, top: -14, right: 34, bottom: 14 },
};
const TOOLS = ".maplibregl-ctrl-top-right > .maplibregl-ctrl";
// Below the map, the card takes the place of the depth.
const FOOT = [
  '[data-panel="below"] .pin-summary',
  '[data-panel="beside"] .depth-readout',
  ".maplibregl-ctrl-attrib",
  ".maplibregl-ctrl-scale",
].join();

/** Measures the map, its buttons and the card as the page draws them now. */
function roomOf(container: HTMLElement, kind: MarkerKind): Room {
  const origin = container.getBoundingClientRect();
  const boxesOf = (selector: string): Box[] =>
    [...container.querySelectorAll(selector)].map((element) => {
      const { left, top, right, bottom } = element.getBoundingClientRect();
      const [dx, dy] = [origin.left, origin.top];
      return { left: left - dx, top: top - dy, right: right - dx, bottom: bottom - dy };
    });
  const card = container.querySelector<HTMLElement>(".anchored-card");
  const { bottom, top } = CARD_CLEARANCE[kind];
  return {
    map: { width: container.clientWidth, height: container.clientHeight },
    marker: MARKER_EDGES[kind],
    card: card && { height: card.offsetHeight, above: -bottom[1], below: top[1] },
    tools: boxesOf(TOOLS),
    foot: boxesOf(FOOT),
  };
}

/** How far a marker whose point is `at`, in pixels inside the map, slides to be in sight with its card. */
export const slideFrom = (map: MapRef, at: { x: number; y: number }, kind: MarkerKind) =>
  slideToShow(at, roomOf(map.getContainer(), kind));
