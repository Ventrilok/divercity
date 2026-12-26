import { text } from "../i18n/text";
import { directionsUrl } from "../lib/directions";
import type { SheetAction } from "../ui/SheetActions";
import type { SiteSheetProps } from "./SiteSheet";

/** A site's icons, the same on its card and on its whole sheet: the way there, then edit and move for a diver. */
export function siteActionsOf({
  site,
  actions,
}: Pick<SiteSheetProps, "site" | "actions">): SheetAction[] {
  const { directions, directionsWord } = text.sites;
  const { edit, move } = text.sheetWords;
  const changes: SheetAction[] = actions
    ? [
        { icon: "edit", name: text.pins.edit, word: edit, onPress: actions.onEdit },
        { icon: "move", name: text.pins.move, word: move, onPress: actions.onMove },
      ]
    : [];
  const there = directionsUrl(site.entry);
  return [{ icon: "directions", name: directions, word: directionsWord, href: there }, ...changes];
}
