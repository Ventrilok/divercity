import type { Site } from "../data/site-row";
import type { SiteForm, SitePanelState } from "./site-panel-state";

/** A refused save of the open site, `before`, once it is read again: its form over `after`. */
export function rebased(
  state: SitePanelState,
  before: Site | null,
  after: Site | undefined,
): SitePanelState {
  if (!state.form || state.form.isNew || !before || !after) return state;
  return { ...state, form: rebasedForm(state.form, before, after) };
}

/**
 * The form of a refused save, over the site as read again (`after`): saving once more must not erase what another diver
 * wrote. What this diver left as it was (`before`) takes the new version; what they changed stays theirs.
 */
function rebasedForm(form: SiteForm, before: Site, after: Site): SiteForm {
  const { draft } = form;
  const kept = <T>(mine: T, was: T, now: T): T => (mine === was ? now : mine);
  const entry = kept(draft.entry, before.entry, after.entry);
  const [mine, was, now] = [draft.facts, before.facts, after.facts];
  return {
    ...form,
    draft: {
      name: kept(draft.name, before.name, after.name),
      description: kept(draft.description, before.description, after.description),
      entry,
      facts: {
        fromShore: kept(mine.fromShore, was.fromShore, now.fromShore),
        byBoat: kept(mine.byBoat, was.byBoat, now.byBoat),
        level: kept(mine.level, was.level, now.level),
        accessNote: kept(mine.accessNote, was.accessNote, now.accessNote),
        entryNote: kept(mine.entryNote, was.entryNote, now.entryNote),
        dangers: kept(mine.dangers, was.dangers, now.dangers),
      },
      lakeId: form.lakeChosen ? draft.lakeId : (after.lakeId ?? undefined),
    },
    lakeFrom: kept(form.lakeFrom, before.entry, after.entry),
  };
}
