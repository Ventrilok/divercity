import type { Wgs84 } from "../lib/coords";
import type { ShownPlace } from "../map/useShownPlace";
import type { PinsPanelProps } from "../pins/PinsPanel";
import type { SitePanel } from "../sites/useSitePanel";

type ShownPin = Pick<PinsPanelProps, "open"> & {
  form: { editor: { pinId: string | null; draft: { point: Wgs84 } } } | null;
  sheet: { pin: { id: string; point: Wgs84 } } | null;
};
type ShownSite = Pick<SitePanel, "site" | "state">;

/** The pin whose card, sheet or form shows, else the site; `null` with neither, or a new one whose point is unknown. */
export function shownPlace({ form, sheet, open }: ShownPin, panel: ShownSite): ShownPlace | null {
  if (form) {
    const { pinId, draft } = form.editor;
    return { key: `form ${pinId ?? "new"} ${open}`, point: draft.point, marker: "pin" };
  }
  if (sheet) return { key: `${sheet.pin.id} ${open}`, point: sheet.pin.point, marker: "pin" };
  const { site, state } = panel;
  if (state.form) {
    const { draft, isNew } = state.form;
    const key = `form ${isNew ? "new" : state.openId} ${state.open}`;
    return draft.entry && { key, point: draft.entry, marker: "site" };
  }
  return site && { key: `${site.id} ${state.open}`, point: site.entry, marker: "site" };
}
