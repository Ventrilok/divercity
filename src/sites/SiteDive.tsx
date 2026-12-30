import type { ReactNode } from "react";
import type { Site, SiteFacts } from "../data/site-row";
import { text } from "../i18n/text";
import { SheetSection } from "../ui/SheetSection";
import { SiteFactRow } from "./SiteFactRow";

type Props = {
  site: Site;
  /** More lines, after the dangers. */
  children?: ReactNode;
};

const waysIn = ({ fromShore, byBoat }: SiteFacts) =>
  [fromShore && text.sites.facts.fromShore, byBoat && text.sites.facts.byBoat]
    .filter(Boolean)
    .join(" · ");

/** « Pour plonger ici »: how hard the site is, how to get into the water, its dangers; nothing without any of them. */
export function SiteDive({ site, children }: Props) {
  const { level, entryNote, dangers } = site.facts;
  const words = text.sites.facts;
  const ways = waysIn(site.facts);
  const hasWayIn = ways !== "" || entryNote.trim() !== "";
  const hasDangers = dangers.trim() !== "";
  if (!level && !hasWayIn && !hasDangers && !children) return null;
  return (
    <SheetSection title={text.sites.divingHere}>
      <ul className="sheet-info">
        {level && (
          <SiteFactRow icon="level" label={words.level}>
            {/* Closed again on the next site. */}
            <details key={site.id} className="site-level">
              <summary>
                <span className="site-fact-value">{words.levels[level].name}</span>{" "}
                <span className="site-level-why">{words.why}</span>
              </summary>
              <p>{words.levels[level].definition}</p>
            </details>
          </SiteFactRow>
        )}
        {hasWayIn && (
          <SiteFactRow icon="steps" label={words.wayIn} note={entryNote}>
            {ways && <span className="site-fact-value">{ways}</span>}
          </SiteFactRow>
        )}
        {hasDangers && <SiteFactRow icon="warning" label={words.dangers} note={dangers} />}
        {children}
      </ul>
    </SheetSection>
  );
}
