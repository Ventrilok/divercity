import type { Site, SiteFields } from "../data/site-row";
import type { Failure, WriteResult } from "../data/write-result";
import type { Wgs84 } from "../lib/coords";

/** The form's fields; a new site's entry is `null` until the map gives it. */
export type SiteDraft = { name: string; description: string; entry: Wgs84 | null };

export type SiteForm = {
  draft: SiteDraft;
  /** A new site, whose entry always follows the map; else the open site's form. */
  isNew: boolean;
  /** The entry follows the map, under the mark at its centre. */
  following: boolean;
};

export type SitePanelState = {
  /** The site whose sheet shows, or whose form is open. */
  openId: string | null;
  form: SiteForm | null;
  /** « Supprimer » was chosen: the sheet asks first. */
  confirming: boolean;
  /** A write is under way: nothing can be started again. */
  busy: boolean;
  failure: Failure | null;
};

export const CLOSED: SitePanelState = {
  openId: null,
  form: null,
  confirming: false,
  busy: false,
  failure: null,
};

/** A form in progress is never replaced by a sheet. */
export function openSite(state: SitePanelState, id: string): SitePanelState {
  return state.form ? state : { ...CLOSED, openId: id };
}

/** The sheet closes; a form in progress stays. */
export function closeSite(state: SitePanelState): SitePanelState {
  return state.form ? state : CLOSED;
}

/** « + Ajouter » then « Un site »: an empty form whose entry follows the map. The open site stays, for « Annuler ». */
export function startNew(state: SitePanelState): SitePanelState {
  const draft = { name: "", description: "", entry: null };
  return {
    ...state,
    form: { draft, isNew: true, following: true },
    confirming: false,
    failure: null,
  };
}

/** « Modifier »: the site's form, its entry staying put until « Déplacer ». */
export function startEdit(state: SitePanelState, site: Site): SitePanelState {
  const draft = { name: site.name, description: site.description, entry: site.entry };
  return {
    ...state,
    form: { draft, isNew: false, following: false },
    confirming: false,
    failure: null,
  };
}

function withForm(state: SitePanelState, change: (form: SiteForm) => SiteForm): SitePanelState {
  return state.form ? { ...state, form: change(state.form) } : state;
}

export function startMove(state: SitePanelState): SitePanelState {
  return withForm(state, (form) => ({ ...form, following: true }));
}

/** « Annuler le déplacement »: the entry goes back to the site's and stops following the map. */
export function cancelMove(state: SitePanelState, site: Site): SitePanelState {
  return withForm(state, (form) => ({
    ...form,
    following: false,
    draft: { ...form.draft, entry: site.entry },
  }));
}

/**
 * The map moved under the mark: its point is the entry while it follows, unless the last one is being saved. A
 * failure belongs to the entry it was refused at, so it goes once the entry moves.
 */
export function entryFollowed(state: SitePanelState, point: Wgs84): SitePanelState {
  if (!state.form?.following || state.busy) return state;
  const { entry } = state.form.draft;
  if (entry?.lat === point.lat && entry.lon === point.lon) return state;
  const moved = withForm(state, (form) => ({ ...form, draft: { ...form.draft, entry: point } }));
  return { ...moved, failure: null };
}

export function draftChanged(state: SitePanelState, draft: SiteDraft): SitePanelState {
  return { ...withForm(state, (form) => ({ ...form, draft })), failure: null };
}

/** « Annuler »: the open site's sheet again, or what showed before a new site. */
export function cancelForm(state: SitePanelState): SitePanelState {
  return { ...state, form: null, failure: null };
}

export function askRemove(state: SitePanelState): SitePanelState {
  return { ...state, confirming: true, failure: null };
}

export function keepSite(state: SitePanelState): SitePanelState {
  return { ...state, confirming: false, failure: null };
}

export function writeStarted(state: SitePanelState): SitePanelState {
  return { ...state, busy: true, failure: null };
}

/** Saved, the site's sheet shows; a failure keeps the form or the question as it was, so the diver can try again. */
export function writeEnded(state: SitePanelState, result: WriteResult): SitePanelState {
  if (result.status === "saved") return { ...CLOSED, openId: result.row.id };
  return { ...state, busy: false, failure: result };
}

/** The open site is gone, read again after a write: its sheet and its form close; a new site's form stays. */
export function withoutGone(
  state: SitePanelState,
  sites: readonly { id: string }[],
): SitePanelState {
  const gone = state.openId !== null && !sites.some(({ id }) => id === state.openId);
  return gone && !state.form?.isNew ? CLOSED : state;
}

/** What « Enregistrer » writes; nothing before the map gives a new site's entry. */
export function fieldsOf({ name, description, entry }: SiteDraft): SiteFields | null {
  return entry && { name: name.trim(), description, entry };
}
