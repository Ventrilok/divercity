import { text } from "../i18n/text";
import { directionsUrl } from "../lib/directions";
import { SheetActions, type SheetAction } from "../ui/SheetActions";
import { siteFailureText } from "./site-failures";
import type { SiteSheetProps } from "./SiteSheet";

type Props = Pick<SiteSheetProps, "site" | "actions" | "failure">;

function actionsOf({ site, actions }: Props): SheetAction[] {
  const { directions, directionsWord } = text.sites;
  const { edit, move } = text.sheetWords;
  const changes: SheetAction[] = actions
    ? [
        { icon: "edit", name: text.pins.edit, word: edit, tone: "dark", onPress: actions.onEdit },
        { icon: "move", name: text.pins.move, word: move, onPress: actions.onMove },
      ]
    : [];
  const there = directionsUrl(site.entry);
  return [{ icon: "directions", name: directions, word: directionsWord, href: there }, ...changes];
}

/** The chosen site's row of icons, the same on its card and on its whole sheet, and why its deletion was refused. */
export function SiteActions(props: Props) {
  return (
    <>
      <SheetActions
        actions={actionsOf(props)}
        remove={props.actions?.remove ?? null}
        question={text.sites.confirmRemove}
      />
      {props.failure && <p role="alert">{siteFailureText(props.failure)}</p>}
    </>
  );
}
