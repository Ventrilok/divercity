import { dateLocale, text } from "../i18n/text";
import { formatDay } from "../lib/format";
import { SheetFoot } from "../ui/SheetFoot";
import { SheetRemove } from "../ui/SheetRemove";
import { siteFailureText } from "./site-failures";
import type { SiteSheetProps } from "./SiteSheet";

type Props = Pick<SiteSheetProps, "site" | "actions" | "failure">;

/** The foot of a site's sheet: its last change, why its deletion was refused, and « Supprimer ». */
export function SiteFoot({ site, actions, failure }: Props) {
  const modified = text.sites.modified(formatDay(site.updatedAt, dateLocale()));
  return (
    <SheetFoot modified={modified} author={site.authorName}>
      {/* Above the question, which a refusal leaves in sight. */}
      {failure && <p role="alert">{siteFailureText(failure)}</p>}
      {actions && <SheetRemove remove={actions.remove} question={text.sites.confirmRemove} />}
    </SheetFoot>
  );
}
