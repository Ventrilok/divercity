import { text } from "../i18n/text";
import { SheetActions } from "../ui/SheetActions";
import { siteActionsOf } from "./site-actions";
import { siteFailureText } from "./site-failures";
import type { SiteSheetProps } from "./SiteSheet";

type Props = Pick<SiteSheetProps, "site" | "actions" | "failure">;

/** The row of icons of a site's card, « Supprimer » last, and why its deletion was refused. */
export function SiteActions(props: Props) {
  return (
    <>
      <SheetActions
        actions={siteActionsOf(props)}
        remove={props.actions?.remove ?? null}
        question={text.sites.confirmRemove}
      />
      {props.failure && <p role="alert">{siteFailureText(props.failure)}</p>}
    </>
  );
}
