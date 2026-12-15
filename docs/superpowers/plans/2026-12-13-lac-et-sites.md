# Whole lakes and dive sites — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The map covers all of Lake Neuchâtel and any lake added as data only; pins belong to dive sites (a name and one entry point) that any
diver can create, rename, move and delete.

**Architecture:** The pipeline smooths and contours the lake in blocks so it fits in memory. The `sites` table is
split into `lakes` (level, bounds, tiles, read-only) and `sites` (name, entry point, wiki-editable with history and
a write limit, like pins). The front end reads the lakes from the database and adds one
pair of map sources per lake (PMTiles only fetch what is in view), loads every pin and site at once, draws sites as
named markers, and the pin form chooses the site, nearest first.

**Tech Stack:** Python (numpy, contourpy, tippecanoe), Postgres/PostGIS with pgTAP, React 19, react-map-gl,
supabase-js, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-13-lac-et-sites-design.md`

## Global Constraints

- Five PRs, each targeting `main` (never stacked), each < 400 changed lines. One branch per PR.
- Lake id `neuchatel`, name « Lac de Neuchâtel », level `429.30`, LV95 bounds `2538000 1181000 2572000 1211000`,
  tiles at `/tiles/neuchatel/`. Raw tiles are in `data/lacneuchatel/` (312 files).
- Adding a lake needs no code: its tiles under `/tiles/<id>/` and one `lakes` row. A site's `lake_id` is computed by
  the database from its entry point (the smallest lake whose bounds cover it), or null when no lake covers it (river,
  lake without tiles); clients never send it.
- Map title and side menu: `fr.map.title = "Carte des lacs"`.
- Site « Boudry plage » keeps id `boudry`; entry point `46.952388, 6.873768` (today's map centre, provisional).
- Nearest-site radius `NEAR_SITE_M = 1000`. The database enforces it: a live pin lies within 1000 m of its site's entry
  (issue 174). Site write limit: 60 per 10 minutes, counted in `site_revisions`.
- Site name: 1 to 80 characters, same trimmed/printable rules as pin names, unique per lake on
  `lower(regexp_replace(normalize(name, nfkd), '[̀-ͯ]', '', 'g'))` among live sites; sites without a lake are one group (`nulls not distinct`).
- Interface text in `src/i18n/` only. Files ≤ 200 lines, functions ≤ 50. No new dependency.
- Every migration rule is explained in its PR for the owner's line-by-line review.
- `src/sites/` is a new feature folder: it does not import `src/pins/` and vice versa; `App.tsx` and
  `src/screens/` assemble them. Shared pure code goes in `src/lib/`.

## Review Focus

- A site deleted while another diver saves a pin on it → the pin is refused, never left on a deleted site (row lock
  in `stamp_pin`). Test in Task 2.
- A new site whose name already exists on the lake, with other case or accents (« boudry PLAGE », « Boudry plâge »)
  → refused, the form says the name is taken. Tests in Tasks 2 and 6.
- Pin saved with « Nouveau site »: the site is created but the pin write fails → a retry must reuse the new site,
  not create it twice. Test in Task 6.
- An entry point outside the lake bounds (a mis-tap far away, a crafted request) → refused by the database. Test in
  Task 2.
- Restoring one of my deleted pins whose site was deleted since → refused with a message, the pin stays offline.
  Test in Task 2.

---

## PR 1 — `feature/lake-tiles-in-blocks`

### Task 1: Smooth and contour in blocks; build the lake's tiles

**Files:** modify `pipeline/smoothing.py`, `pipeline/build_site.py`, `pipeline/README.md`; tests in
`pipeline/test_smoothing.py`, `pipeline/test_build_site.py`.

**Interfaces:**
- Produces: `smooth_in_blocks(grid_m: np.ndarray, sigma_m: float, block_cells: int) -> np.ndarray` (float32, same
  shape); `isobath_lines_in_blocks(smoothed_m, bounds, lake_level_m, block_cells) -> list[tuple[int, np.ndarray]]`
  in `build_site.py`. Constant `BLOCK_CELLS = 2000`.

- [ ] Test `test_smooth_in_blocks_matches_whole_grid`: random 50×70 grid with NaN holes, `block_cells=16`,
  `np.testing.assert_allclose(smooth_in_blocks(g, 1.0, 16), smooth(g, 1.0), rtol=1e-6, equal_nan=True)`.
- [ ] Test `test_block_isobaths_match_whole_grid`: synthetic bowl 60×60, block 16; for every depth, the summed
  length of block lines equals the whole-grid lines' within 1e-6 m.
- [ ] Run `pytest pipeline` → both FAIL (names undefined).
- [ ] `smooth_in_blocks`: each block is read with a margin of `ceil(3 * sigma_m)` cells, smoothed with `smooth`,
  and only its core written to a float32 output.
- [ ] `isobath_lines_in_blocks`: each block's view extends one cell east and south so lines meet at block edges;
  call `isobath_lines` with the block's own `Bounds`.
- [ ] `main` uses both (the depth tiles keep reading the raw grid). README: whole-lake command with the bounds and
  folder above, peak memory about 10 GB.
- [ ] `pytest pipeline` → PASS. Run the whole lake:
  `pipeline/build_site.py --tiles data/lacneuchatel --bounds 2538000 1181000 2572000 1211000 --lake-level 429.3 --out public/tiles/neuchatel`.
  Open both files on pmtiles.io; note their sizes in the PR.
- [ ] Commit, push, PR. **Then the owner uploads `public/tiles/neuchatel/` to the host's `tiles/neuchatel/`**: PR 3's
  checks download them from there.

## PR 2 — `feature/lakes-and-sites-schema`

### Task 2: Lakes, sites, site history and limit, site on pins

**Files:** create `supabase/migrations/20261214100000_lakes_and_sites.sql`, `supabase/tests/lakes.test.sql`,
`supabase/tests/site_revisions.test.sql`; modify `supabase/tests/sites.test.sql`, `supabase/tests/pins.test.sql`,
`src/data/database.types.ts` (regenerated), `docs/architecture.md` (tables, scope « Autres sites et lacs »).

**Interfaces:**
- Produces: `public.lakes (id, name, lake_level_m, bounds, tiles_url)`; `public.sites (id text default
  gen_random_uuid()::text, lake_id, name, entry geography(Point), created_by, updated_by, created_at, updated_at,
  deleted_at)`; `public.site_revisions (id, site_id, action, snapshot, changed_by, changed_at)`;
  `public.is_clean_name(text) returns boolean` (immutable); `pins.site_id` updatable.
- Error codes the front end reads: `23505` name taken, `23503` site in use or deleted, `23514` refused,
  `PT429` limited.

Migration, in order:
- [ ] `lakes` created from the `sites` row (RLS: everyone selects, nobody writes); `bounds` becomes the whole-lake
  rectangle, `tiles_url` `/tiles/neuchatel`. Columns `lake`, `lake_level_m`, `bounds`, `tiles_url` dropped from
  `sites`; `lake_id` (FK, nullable, set by `stamp_site`, granted to nobody), `entry` (not empty, set for
  `boudry`), authorship and dates added.
- [ ] `is_clean_name` holds the trimmed and printable rules now in `pins` and `profiles`; their constraints, and the
  new `sites_name_clean`, call it. `sites_name_length` 1–80.
- [ ] Unique index `sites_name_unique` on `(lake_id, <folded name>)` `nulls not distinct` where `deleted_at is null`.
- [ ] Grants: insert `(name, entry)`, update `(name, entry, deleted_at)` to `authenticated`. Policies:
  visitors read live sites, divers read all, divers create, divers edit live sites.
- [ ] `stamp_site` (before insert or update of `name, entry, deleted_at`): stamps authorship and dates as
  `stamp_pin` does; sets `lake_id` to the smallest lake whose bounds cover the entry, or null outside every lake;
  refuses moving the entry when a live pin of the site would lie more than 1000 m away (`23514`, message with the
  count); refuses any change to a deleted
  site from a session (`42501`); on deletion, refuses when a live pin uses the site (`23503`).
- [ ] `record_site_revision`, `limit_site_writes` (60 / 10 min on `site_revisions`), and a `serialize` trigger on
  `sites` that reuses `serialize_pin_writes()`.
- [ ] `stamp_pin` replaced: locks the pin's site row `for share` and refuses (`23503`) a live pin on a deleted site.
  It also refuses (`23514`) a live pin more than 1000 m from its site's entry, on insert and on a change of `geom`
  or `site_id`.
  The four pin triggers are recreated with `site_id` in their column lists; `grant update (site_id)`.

Tests (pgTAP), each a named assertion:
- [ ] `lakes`: visitor and diver read `neuchatel` with its four values; nobody inserts, updates, deletes.
- [ ] `sites`: `boudry` is on `neuchatel` with its entry; a diver creates « Vaumarcus » and it lands on
  `neuchatel` without sending a lake; « boudry PLAGE » and
  « Boudry plâge » throw `23505`; an entry at Zurich (8.54, 47.37) creates a site with no lake; two sites without a lake cannot share a name
  (`23505`); moving `boudry`'s entry 2 km away throws `23514`; a visitor cannot create; a
  diver renames and moves a live site; with a second lake inserted by the test, moving an entry into it moves the
  site to that lake; deleting `boudry` (has pins) throws `23503`; deleting an empty site works
  and a later rename throws `42501`; a diver cannot write `lake_id`.
- [ ] `site_revisions`: create, rename and delete each add one line with the right action and author; the 61st
  site change in 10 minutes throws `PT429`.
- [ ] `pins`: a diver moves a pin to another live site; a pin 1.5 km from its site's entry throws `23514`, on
  creation and on a move; moving a pin to a site 2 km away throws `23514`; a pin created on a deleted site throws `23503`; restoring a
  pin whose site was deleted throws `23503`.
- [ ] `supabase db reset`, `supabase test db` → all pass; `npm run db:types`; `npm run check` → pass (the front end
  does not read `sites` yet).
- [ ] Commit, push, PR with one paragraph per rule. The PR gives the owner a read-only SQL query listing the hosted pins more than
  1000 m from Boudry plage's entry, to run before the release.

## PR 3 — `feature/lakes-map`

### Task 3: One pair of sources per lake

**Files:** create `src/data/lakes-repository.ts`, `src/map/lake-depth.ts` (replaces `boudry-depth.ts`); modify
`src/map/site.ts` (keeps `START`, `MIN_ZOOM`, `TILES_MAX_ZOOM`; `tilesUrl` removed), `depth-layers.ts`,
`isobath-layers.ts`, `style.ts` (+ `style.test.ts`), `useReportedView.ts`, `MapView.tsx`, the four users of
`readBoudryDepth`, `src/screens/MapScreen.tsx`, `src/App.tsx`, `src/i18n/fr.ts` (`site` → `map.title`),
`src/shell/SideMenuSite.tsx`, `src/map/MapTopLeft.tsx`, `src/pins/PinsPage.tsx`, `src/auth/AuthPage.tsx`,
`e2e/tiles.ts` (`expectLakeTilesServed`), `.github/workflows/ci.yml` (fetch `/tiles/neuchatel/`), `README.md`.

**Interfaces:**
- Produces: `LakeTiles = { id: string; name: string; tilesUrl: string }`; `listLakes(): Promise<LakeTiles[] |
  null>`; `mapStyle(view, origin, palette, lakes: readonly LakeTiles[])` with sources `depth-<id>` and
  `isobaths-<id>`, all depth layers before all isobath layers; `registerLakes(lakes, origin)` and
  `readDepth(point: Wgs84): Promise<number | null>` in `lake-depth.ts` (one archive and one depth reader per lake;
  the lake is the one whose PMTiles header bounds cover the point; none → `null`). `MapView` takes
  `lakes: readonly LakeTiles[]`.
- [ ] Test `style.test.ts`: two lakes → four lake sources with their URLs, and every `depth-colours-*` layer comes
  before the first `isobaths-*` layer; no lakes → only the basemap.
- [ ] e2e `depth.spec.ts`: "reads the depth off Vaumarcus": a number at a point in the water off Vaumarcus, outside
  the old Boudry bounds (pick it on the built map, write it in the test).
- [ ] `App` loads the lakes once; until they arrive the map shows the basemap alone.
- [ ] `npm run check`, `npx playwright test e2e/depth.spec.ts e2e/map.spec.ts` → pass.

### Task 4: Every pin, with its site

**Files:** modify `src/data/pin-row.ts`, `src/data/pins-repository.ts`, `src/data/write-result.ts` (+ test),
`src/pins/usePins.ts`, `src/pins/usePinsPanel.ts`, `src/App.tsx`, `e2e/pins-api.ts`.

**Interfaces:**
- Produces: `Pin.siteId: string`; `PinFields.siteId: string`; `listPins()` and `listMyDeletedPins(userId)` without
  a site filter; `createPin(fields)` (site in the fields); `WriteFailure` gains `"taken"` (`23505`) and `"in-use"`
  (`23503`).
- [ ] Test `write-result.test.ts`: `23505` → `taken`, `23503` → `in-use`.
- [ ] Until Task 6, new pins get `siteId: "boudry"` in `newDraft`; the board no longer takes a site id.
- [ ] `npm run check`, full `npm run e2e` once → pass. Commit, push, PR.

## PR 4 — `feature/sites-on-map`

### Task 5: Site markers and the site card

**Files:** create `src/data/site-row.ts`, `src/data/sites-repository.ts`, `src/sites/useSites.ts`,
`src/sites/SiteMarkers.tsx`, `src/sites/SiteCard.tsx`, `src/sites/useSiteCard.ts`, `src/i18n/fr-sites.ts`,
`e2e/sites.spec.ts`; modify `src/map/MapView.tsx`, `src/map/useMapClick.ts`, `src/screens/MapScreen.tsx`,
`src/App.tsx`.

**Interfaces:**
- Produces: `Site = { id: string; lakeId: string; name: string; entry: Wgs84; updatedAt: string }`;
  `listSites(): Promise<Site[] | null>` (live only, by name); `createSite(name, entry): Promise<WriteResult>`;
  `renameSite(site, name)`, `moveSite(site, entry)`, `removeSite(site)`: `Promise<WriteResult>`, guarded on
  `updated_at` like `guardedUpdate`. `useSites(): { sites: readonly Site[]; reload: () => Promise<Site[] |
  null> }`.
- `MapView` gains `siteMarkers: ReactNode` (rendered inside the map) and `onPick: ((point: Wgs84) => void) | null`:
  when set, a map tap calls it and nothing else. `SiteCard` takes `pinCount: number`, which `MapScreen` counts
  from the board's pins (`src/sites/` never imports `src/pins/`).
- [ ] e2e `sites.spec.ts`: « Boudry plage » shows on the map at zoom 10 and 16; a tap opens its card with its pin
  count; a diver renames a test site, moves its entry by « Déplacer » then a tap, and deletes it; « Supprimer » is
  absent on « Boudry plage »; a visitor sees the card without actions.
- [ ] Markers are buttons (`aria-label` = site name) drawn with `Marker`; the card uses `AnchoredCard`. Failures
  show `fr.sites.taken`, `fr.sites.inUse`, `fr.sites.limited`, `fr.sites.failed`.
- [ ] `npm run check`, `npx playwright test e2e/sites.spec.ts` → pass. Commit, push, PR.

## PR 5 — `feature/pin-site-field`

### Task 6: Site field in the pin form

**Files:** create `src/lib/nearest-sites.ts` (+ test), `src/pins/SiteField.tsx`; modify `src/pins/draft.ts`
(+ test), `src/pins/PinEditor.tsx`, `src/pins/usePinForm.ts`, `src/pins/usePinsPanel.ts`, `src/i18n/fr.ts`,
`src/App.tsx`, `e2e/pins.spec.ts` (or the existing creation spec).

**Interfaces:**
- Consumes: `Site`, `createSite`, `useSites` (Task 5), `PinFields.siteId` (Task 4).
- Produces: `sitesByDistance<T extends { name: string; entry: Wgs84 }>(sites: readonly T[], from: Wgs84): T[]`
  (distance, then `fr` collator on name); `NEAR_SITE_M = 1000`. Draft gains
  `site: { kind: "existing"; id: string } | { kind: "new"; name: string }`; `newDraft(place, sites)`.
- [ ] Tests `nearest-sites.test.ts`: order by distance; equal distance → alphabetical (« Alpha » before « Bêta »).
  `sitesNear` keeps only sites within `NEAR_SITE_M`; the site field lists those plus « Nouveau site ».
- [ ] Tests `draft.test.ts`: nearest site at 900 m preselected; nearest at 1100 m → `{ kind: "new", name: "" }`;
  no site → new; `draftFromPin` keeps the pin's site.
- [ ] `usePinForm.save`: with a new site, `createSite(name, draft.point)` first; once saved, the draft
  becomes `{ kind: "existing", id }` and sites reload, so a failed pin write retried does not create it again.
- [ ] e2e: a pin placed far from any site offers « Nouveau site », saves both, and the site shows on the map; a pin
  near Boudry gets « Boudry plage »; a taken name shows `fr.sites.taken` and keeps the form.

### Task 7: Lake and site filters on the pins page

**Files:** create `src/pins/PlaceFilters.tsx`; modify `src/pins/PinsPage.tsx`, `src/screens/PinsScreen.tsx`,
`e2e/pins-page.spec.ts`.

- [ ] e2e: choosing « Boudry plage » hides a pin of another site; export holds only the shown pins.
- [ ] Two `<select>`: « Tous les lacs » plus every lake, plus « Autres plans d'eau » (sites without a lake), then « Tous les sites » plus the sites of the chosen lake,
  by name; local to the page; the table and export use them. `PinsScreen` passes lakes and sites as plain data.
- [ ] `npm run check`, full `npm run e2e` once → pass. Commit, push, PR.

## Local trial — lakes of Zug and Thun (not shipped)

### Task 8: Add two lakes as data only

- [ ] Build `data/zugersee` and `data/thunersee` into `public/tiles/zug/` and `public/tiles/thoune/` (bounds from
  the tile names, levels to look up at swisstopo, approximate values accepted and noted).
- [ ] Insert both `lakes` rows in the local database with `psql` (no migration), reload the site.
- [ ] Check without changing code: both lakes draw, the depth reads on each, a site and a pin can be created on
  each, the pins page filters by lake. Report what failed, if anything; screenshots for the owner.

## Release

Owner: tiles already on the host since PR 1; publish one release after PR 5 (or after PR 3 for the map alone).
Claude drafts the notes. The Boudry tiles stay on the host until the owner removes them.
