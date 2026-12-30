import type { Page } from "@playwright/test";

type PlaceRow = {
  kind: "defibrillator" | "parking" | "toilets" | "stop";
  name: string;
  opening_hours: string | null;
  lat: number;
  lon: number;
  distance_m: number;
  collected_on: string;
};

/** A place as the database gives it. */
export const placeRow = (kind: PlaceRow["kind"], changed: Partial<PlaceRow> = {}): PlaceRow => ({
  kind,
  name: "",
  opening_hours: null,
  lat: 46.95,
  lon: 6.87,
  distance_m: 154,
  collected_on: "2026-12-28",
  ...changed,
});

/** Answers in place of the database, whose table of places is empty in CI and full elsewhere. `null` is a failure. */
export async function servePlaces(
  page: Page,
  answer: (siteId: string) => PlaceRow[] | null | Promise<PlaceRow[]>,
): Promise<void> {
  await page.route(/\/rest\/v1\/rpc\/nearest_places/, async (route) => {
    const { site } = route.request().postDataJSON() as { site: string };
    const json = await answer(site);
    await (json ? route.fulfill({ json }) : route.abort());
  });
}
