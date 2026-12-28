import type { ReactNode } from "react";
import type { Lake } from "../data/lake-row";
import type { Site } from "../data/site-row";
import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import { PositionRow } from "../ui/PositionRow";
import { SheetSection } from "../ui/SheetSection";
import { SiteFactRow } from "./SiteFactRow";

/** The site's water body: its kind says nothing more for a lake, only for a river or a pond. */
function LakeRow({ lake: { name, kind, tilesUrl } }: { lake: Lake }) {
  return (
    <li className="sheet-info-row">
      <Icon name="lake" />
      <span className="sheet-info-text">
        {kind === "lake" ? name : `${name} · ${text.sites.lakeKind[kind]}`}{" "}
        {tilesUrl === null && <span className="sheet-info-detail">{text.sites.noDepthMap}</span>}
      </span>
    </li>
  );
}

type Props = {
  site: Site;
  lake: Lake | null;
  /** More lines, after the text on access and parking. */
  children?: ReactNode;
};

/** « Y aller »: the site's water and position, then how to get there. */
export function SiteAccess({ site, lake, children }: Props) {
  const { accessNote } = site.facts;
  return (
    <SheetSection title={text.sites.gettingThere}>
      <ul className="sheet-info">
        {lake && <LakeRow lake={lake} />}
        <PositionRow point={site.entry} />
        {accessNote.trim() !== "" && (
          <SiteFactRow icon="parking" label={text.sites.facts.accessNote} note={accessNote} />
        )}
        {children}
      </ul>
    </SheetSection>
  );
}
