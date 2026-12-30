import { NO_FACTS, type Site, type SiteFacts } from "../data/site-row";
import type { Failure, WriteResult } from "../data/write-result";
import type { Wgs84 } from "../lib/coords";

/** The form's fields; a new site's entry is `null` until the map gives it. */
export type SiteDraft = {
  name: string;
  description: string;
  entry: Wgs84 | null;
  facts: SiteFacts;
  /** `null` when the diver's is not in the list; `undefined` while nothing is chosen. */
  lakeId: string | null | undefined;
};

export type SiteForm = {
  draft: SiteDraft;
  /** A new site, whose entry always follows the map; else the open site's form. */
  isNew: boolean;
  /** The entry follows the map, under the mark at its centre. */
  following: boolean;
  /** The site's whole sheet showed before the form, not its short card: « Annuler » gives back the one that did. */
  fromSheet: boolean;
  /** The diver chose the water body in this form: a suggestion never replaces it, and it is written. */
  lakeChosen: boolean;
  /** The entry the water body was given for, when the form opened or at the diver's last choice. */
  lakeFrom: Wgs84 | null;
};

export type SitePanelState = {
  /** The site whose sheet shows, or whose form is open. */
  openId: string | null;
  /** Unfolded: the panel holds the whole sheet; folded, the map shows the site's short card. */
  open: boolean;
  form: SiteForm | null;
  /** « Supprimer » was chosen: the sheet asks first. */
  confirming: boolean;
  /** A write is under way: nothing can be started again. */
  busy: boolean;
  failure: Failure | null;
};

export const CLOSED: SitePanelState = {
  openId: null,
  open: false,
  form: null,
  confirming: false,
  busy: false,
  failure: null,
};

/** The map shows the site's card: only a press on it opens the panel. A form in progress is never replaced. */
export function openSite(state: SitePanelState, id: string): SitePanelState {
  return state.form ? state : { ...CLOSED, openId: id };
}

/** The sheet closes; a form in progress stays. */
export function closeSite(state: SitePanelState): SitePanelState {
  return state.form ? state : CLOSED;
}

/** « + Ajouter » then « Un site »: an empty form whose entry follows the map. The open site stays, for « Annuler ». */
export function startNew(state: SitePanelState): SitePanelState {
  const draft = { name: "", description: "", entry: null, facts: NO_FACTS, lakeId: undefined };
  return {
    ...state,
    open: true,
    form: {
      draft,
      isNew: true,
      following: true,
      fromSheet: state.open,
      lakeChosen: false,
      lakeFrom: null,
    },
    confirming: false,
    failure: null,
  };
}

/** « Modifier »: the site's form, its entry staying put until « Déplacer ». */
export function startEdit(state: SitePanelState, site: Site): SitePanelState {
  const { name, description, entry, facts, lakeId } = site;
  const draft = { name, description, entry, facts, lakeId: lakeId ?? undefined };
  return {
    ...state,
    open: true,
    form: {
      draft,
      isNew: false,
      following: false,
      fromSheet: state.open,
      lakeChosen: false,
      lakeFrom: entry,
    },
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

/** Only what the diver changed: the entry may have moved since the form was last shown. */
export function draftChanged(state: SitePanelState, change: Partial<SiteDraft>): SitePanelState {
  const changed = withForm(state, (form) => ({ ...form, draft: { ...form.draft, ...change } }));
  return { ...changed, failure: null };
}

/** The diver chose a water body, or that theirs is not in the list. */
export function lakeChosen(state: SitePanelState, lakeId: string | null): SitePanelState {
  const chosen = withForm(state, (form) => ({
    ...form,
    draft: { ...form.draft, lakeId },
    lakeChosen: true,
    lakeFrom: form.draft.entry,
  }));
  return { ...chosen, failure: null };
}

/** « Annuler »: the open site's sheet or short card again, or what showed before a new site. */
export function cancelForm(state: SitePanelState): SitePanelState {
  return { ...state, open: state.form?.fromSheet ?? state.open, form: null, failure: null };
}

/** Unfolded, the panel holds the whole sheet or the form; folded, the map shows the site's short card. */
export function toggleFold(state: SitePanelState): SitePanelState {
  return { ...state, open: !state.open };
}

export function fold(state: SitePanelState): SitePanelState {
  return { ...state, open: false };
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

/** Saved, the site shows as before its form, its card or its whole sheet, a new site its card; a failure keeps the form or the question as it was, so the diver can try again. */
export function writeEnded(state: SitePanelState, result: WriteResult): SitePanelState {
  if (result.status === "saved") {
    const open = state.form !== null && !state.form.isNew && state.form.fromSheet;
    return { ...CLOSED, openId: result.row.id, open };
  }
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
