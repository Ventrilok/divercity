import { Marker } from "react-map-gl/maplibre";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import { directionsUrl } from "../lib/directions";
import { groupByScreen } from "../lib/pin-groups";
import { placePreview } from "./place-preview";
import { SiteGroupMarkers } from "./SiteGroupMarkers";
import { SitePreview, type SiteFacts } from "./SitePreview";
import { SITE_GROUP_RADIUS_PX, type FarView } from "./usePinGroups";
import "./site-marker.css";

/** `facts` for the card under the pointer; without them, no card. */
export type MapSite = { id: string; name: string; entry: Wgs84; facts?: SiteFacts };

type SiteMarkersProps = {
  sites: readonly MapSite[];
  /** In the far view, nearby sites group; `null` in the near view, where every site stands alone and the pins show. */
  far: FarView | null;
  /** The site whose card, sheet or form shows. */
  chosenId: string | null;
  onSelect: (id: string) => void;
  /** While a point follows the map: the labels stay in sight, but the keyboard passes them by. */
  inert: boolean;
  /** The card's link icon: shares the site. */
  onShare: (site: MapSite) => void;
};

const onCardIcons = (target: EventTarget | null) =>
  target instanceof Element && target.closest(".pin-preview-actions") !== null;

/** A press on the label or its card opens the site; the card's icons do their own thing. */
const pressOn =
  (id: string, onSelect: (id: string) => void) => (event: { originalEvent: MouseEvent }) => {
    // The click must not reach the map, which would read the depth there or close the card.
    event.originalEvent.stopPropagation();
    if (!onCardIcons(event.originalEvent.target)) onSelect(id);
  };

// The dot's centre, 10 px from the label's left edge, sits on the entry point.
const DOT_OFFSET: [number, number] = [-10, 0];

/** The sites' labels; in the far view, those that would cover each other are one, except the chosen site's. */
export function SiteMarkers({ far, ...labels }: SiteMarkersProps) {
  const { sites, chosenId, inert } = labels;
  const items = sites.map((site) => ({ site, point: site.entry, selected: site.id === chosenId }));
  const grouped = far && groupByScreen(items, far.zoom, SITE_GROUP_RADIUS_PX);
  const alone = grouped ? grouped.singles.map(({ site }) => site) : sites;
  // One shape in both views: a label that stays is not drawn anew, and keeps the keyboard.
  return (
    <>
      <SiteLabels {...labels} sites={alone} counts={far?.counts} />
      {grouped && <SiteGroupMarkers groups={grouped.groups} counts={far.counts} inert={inert} />}
    </>
  );
}

type SiteLabelsProps = Omit<SiteMarkersProps, "far"> & {
  counts: ReadonlyMap<string, number> | undefined;
};

/**
 * Each site's name in a label whose dot marks the entry point; in the far view, followed by its count of shown pins,
 * if any.
 */
function SiteLabels({ sites, counts, chosenId, onSelect, inert, onShare }: SiteLabelsProps) {
  return sites.map((site) => {
    const { id, name, entry, facts } = site;
    const count = counts?.get(id);
    return (
      <Marker
        key={id}
        anchor="left"
        offset={DOT_OFFSET}
        // As a chosen pin: no neighbour covers it.
        style={{ zIndex: id === chosenId ? 1 : 0 }}
        longitude={entry.lon}
        latitude={entry.lat}
        onClick={pressOn(id, onSelect)}
      >
        <span className="pin-marker-wrap" onPointerEnter={placePreview} onFocus={placePreview}>
          <button
            type="button"
            className="site-marker"
            aria-label={count === undefined ? name : `${name}, ${text.sites.pinCount(count)}`}
            data-site-id={id}
            data-selected={id === chosenId}
            inert={inert}
          >
            <span className="site-marker-pill">
              <span className="site-marker-dot" />
              <span className="site-marker-name">{name}</span>
              {count !== undefined && <span className="site-marker-count">· {count}</span>}
            </span>
          </button>
          {facts && !inert && (
            <SitePreview
              name={name}
              {...facts}
              directions={directionsUrl(entry)}
              onShare={() => onShare(site)}
            />
          )}
        </span>
      </Marker>
    );
  });
}
