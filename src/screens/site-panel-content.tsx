import type { Pin } from "../data/pin-row";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import { deepestPin } from "../lib/deepest-pin";
import { pinsOutOfReach } from "../lib/nearest-sites";
import type { NamedLake } from "../lib/lake-tiles";
import { sitePinsAddress } from "../lib/routes";
import { Link } from "../links/Link";
import { SiteForm } from "../sites/SiteForm";
import type { SiteSheetProps } from "../sites/SiteSheet";
import type { SitePanel } from "../sites/useSitePanel";
import { Icon } from "../ui/Icon";

type FormContext = {
  /** The live pins: while an existing site's entry follows the map, those it would leave more than 1 km away. */
  pins: readonly Pin[];
  /** A position typed for the entry: the map brings it under the mark. */
  goTo: (point: Wgs84) => void;
  /** « Annuler » on the form. */
  onCancel: () => void;
};

/** A site's form while one is open, with the words of the panel's handle; else `null`. */
export function siteFormContent(panel: SitePanel, context: FormContext) {
  const { state, site } = panel;
  if (!state.form) return null;
  const { isNew, following, draft } = state.form;
  const entry = draft.entry;
  const moving = !isNew && following && site && entry;
  const content = (
    <SiteForm
      form={state.form}
      busy={state.busy}
      failure={state.failure}
      strandedPins={moving ? pinsOutOfReach(context.pins, site.id, entry) : 0}
      lakes={panel.lakes}
      onChange={panel.change}
      onChooseLake={panel.chooseLake}
      onSave={panel.save}
      onCancel={context.onCancel}
      onStartMove={panel.startMove}
      onCancelMove={panel.cancelMove}
      onPoint={context.goTo}
    />
  );
  return { title: state.form.isNew ? text.sites.newTitle : text.sites.editTitle, content };
}

type SheetContext = {
  /** The live pins, for the open site's deepest pin and count. */
  pins: readonly Pin[];
  lakes: readonly NamedLake[];
  /** `undefined` while the session is unknown. */
  signedIn: boolean | undefined;
  /** « Modifier »: the site's form, in the panel. */
  onEdit: () => void;
  /** Before the pins page opens on the site's pins. */
  onSeePins: () => void;
};

/** The open site's sheet, while no form is open; else `null`. */
export function siteSheetOf(panel: SitePanel, context: SheetContext): SiteSheetProps | null {
  const { state, site } = panel;
  if (state.form || !site) return null;
  const remove = {
    confirming: state.confirming,
    removing: state.busy,
    onAsk: panel.askRemove,
    onKeep: panel.keep,
    onRemove: panel.remove,
  };
  const pinCount = context.pins.filter(({ siteId }) => siteId === site.id).length;
  const pinsLink =
    pinCount > 0 ? (
      <Link
        className="sheet-tile-link number"
        href={sitePinsAddress(site.id)}
        onNavigate={context.onSeePins}
        aria-label={text.sites.pinCount(pinCount)}
      >
        {pinCount}
        <Icon name="chevron" />
      </Link>
    ) : null;
  return {
    site,
    lakeName: context.lakes.find(({ id }) => id === site.lakeId)?.name ?? null,
    deepest: deepestPin(context.pins, site.id),
    pinCount,
    pinsLink,
    actions: context.signedIn ? { onEdit: context.onEdit, onMove: panel.move, remove } : null,
    invite: context.signedIn === false,
    failure: state.failure,
    onClose: panel.close,
  };
}
