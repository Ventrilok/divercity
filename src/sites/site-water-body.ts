import type { Lake } from "../data/lake-row";
import type { SiteFields } from "../data/site-row";
import { suggestedLake } from "../lib/suggested-lake";
import type { SiteForm } from "./site-panel-state";
import type { LakesState } from "./useLakes";

/**
 * The water body the form shows: the draft's, or for a new site whose diver chose none, the one the map suggests.
 * `null` is « not in the list »; `undefined`, nothing chosen, or a water body removed since.
 */
export function shownLake(
  { draft: { lakeId, entry }, isNew }: SiteForm,
  lakes: readonly Lake[],
): string | null | undefined {
  if (lakeId === null) return null;
  const id = lakeId ?? (isNew && entry ? suggestedLake(lakes, entry) : null);
  return lakes.find((lake) => lake.id === id)?.id;
}

/** The form cannot be saved as it stands. A list that failed blocks nothing, one being read only a new site. */
export function mustChooseLake(form: SiteForm, { status, lakes }: LakesState): boolean {
  if (status === "failed" || (!form.isNew && !form.lakeChosen)) return false;
  return shownLake(form, lakes) === undefined;
}

/** The mapped lake the entry has come onto since the water body was chosen, when it is another one. */
export function lakeElsewhere(form: SiteForm, lakes: readonly Lake[]): Lake | null {
  const { draft, lakeFrom } = form;
  if (draft.lakeId === undefined || !draft.entry || !lakeFrom) return null;
  const here = suggestedLake(lakes, draft.entry);
  if (here === draft.lakeId || here === suggestedLake(lakes, lakeFrom)) return null;
  return lakes.find(({ id }) => id === here) ?? null;
}

/** What « Enregistrer » writes; nothing before the map gives a new site's entry. */
export function fieldsOf(form: SiteForm, lakes: readonly Lake[]): SiteFields | null {
  const { name, description, entry, facts } = form.draft;
  if (!entry) return null;
  const fields = { name: name.trim(), description, entry, facts };
  // An existing site keeps its water body, unless the diver chose one here.
  if (!form.isNew && !form.lakeChosen) return fields;
  return { ...fields, lakeId: shownLake(form, lakes) ?? null };
}
