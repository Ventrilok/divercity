import { useState } from "react";
import { createSite, removeSite, updateSite } from "../data/sites-repository";
import type { WriteResult } from "../data/write-result";
import type { Wgs84 } from "../lib/coords";
import {
  CLOSED,
  askRemove,
  cancelForm,
  cancelMove,
  closeSite,
  draftChanged,
  entryFollowed,
  fold,
  keepSite,
  lakeChosen,
  openSite,
  startEdit,
  startMove,
  startNew,
  toggleFold,
  withoutGone,
  writeEnded,
  writeStarted,
  type SiteDraft,
  type SitePanelState,
} from "./site-panel-state";
import { rebased } from "./rebased-form";
import { fieldsOf } from "./site-water-body";
import type { LakesState } from "./useLakes";
import type { SitesState } from "./useSites";

/**
 * The site whose sheet or form shows in the panel, a new site's form, and what a diver does on them. After each
 * write the sites are read again: the sheet shows the saved site, and closes once it is gone. While the entry follows
 * the map, the point under the mark is the entry. `startId` is the site whose short card shows first, once it is read.
 */
export function useSitePanel(
  { sites, reload }: SitesState,
  lakes: LakesState,
  startId: string | null,
) {
  const [stored, setState] = useState<SitePanelState>({ ...CLOSED, openId: startId });
  const state = withoutGone(stored, sites);
  const site = sites.find(({ id }) => id === state.openId) ?? null;
  const update = (change: (current: SitePanelState) => SitePanelState) =>
    setState((current) => change(withoutGone(current, sites)));

  const write = async (written: Promise<WriteResult>) => {
    setState(writeStarted);
    const result = await written;
    const after = (await reload())?.find(({ id }) => id === site?.id);
    // The message asks for another water body: the list no longer offers the one that is gone.
    if (result.status === "unknown-lake") await lakes.reload();
    setState((current) => rebased(writeEnded(current, result), site, after));
  };
  const save = () => {
    const fields = state.form && fieldsOf(state.form, lakes.lakes);
    if (!fields || state.busy) return;
    void write(site && !state.form?.isNew ? updateSite(site, fields) : createSite(fields));
  };

  return {
    sites,
    lakes,
    state,
    site,
    open: (id: string) => update((current) => openSite(current, id)),
    close: () => update(closeSite),
    toggle: () => update(toggleFold),
    fold: () => update(fold),
    startNew: () => update(startNew),
    edit: () => site && update((current) => startEdit(current, site)),
    /** « Déplacer » on the sheet: the form, its entry following the map at once. */
    move: () => site && update((current) => startMove(startEdit(current, site))),
    change: (change: Partial<SiteDraft>) => update((current) => draftChanged(current, change)),
    chooseLake: (lakeId: string | null) => update((current) => lakeChosen(current, lakeId)),
    save,
    cancel: () => update(cancelForm),
    startMove: () => update(startMove),
    cancelMove: () => site && update((current) => cancelMove(current, site)),
    askRemove: () => update(askRemove),
    keep: () => update(keepSite),
    remove: () => {
      if (site && !state.busy) void write(removeSite(site));
    },
    /** While the entry follows the map: takes the point under the mark. */
    onFollow: state.form?.following
      ? (point: Wgs84) => update((current) => entryFollowed(current, point))
      : null,
  };
}

export type SitePanel = ReturnType<typeof useSitePanel>;
