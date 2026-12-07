# Right-click and long-press menu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A right click (mouse) or a 500 ms long press (touch) on the map or on a pin opens a small menu: on the map
« Ajouter une épingle », « Mesurer depuis ici », « Partager ce lieu »; on a pin « Modifier », « Supprimer »,
« Mesurer depuis ici », « Partager ».

**Architecture:** `src/map/` detects where the menu was asked (a point or a pin), draws the menu over the map and
runs the map's own actions (measure, place link). The pin actions come in as callbacks from `App.tsx`, built by
`usePinsPanel` in `src/pins/` from new panel-state transitions. The long press keeps today's mechanism
(`usePlaceStart` + `useStartAfterRelease`): what started a placement now opens the menu.

**Tech Stack:** React 19, TypeScript strict, react-map-gl/MapLibre, Vitest, Playwright (phone 390×844, tablet
820×1180, desktop 1280×800).

**Spec:** `docs/superpowers/specs/2026-12-07-menu-clic-droit-design.md`

## Global Constraints

- Menu texts, verbatim: « Ajouter une épingle » (existing `fr.pins.add`), « Mesurer depuis ici », « Partager ce
  lieu », « Modifier » (`fr.pins.edit`), « Supprimer » (`fr.pins.remove`), « Partager ». Share title of a place:
  « DiverCity ». Blocked action: the existing `fr.pins.finishEditing` (« Enregistrez ou annulez d'abord la saisie
  en cours. »). Status texts: the existing `fr.share.copied` and `fr.share.copyThis`.
- New texts go in a `mapMenu` group of `src/i18n/fr.ts` (French, ` ` before « : ? ! » and inside « »).
  Menu names for screen readers: `fr.mapMenu.pointLabel` = « Actions sur ce point »,
  `fr.mapMenu.pinLabel(name)` = `Actions sur « ${name} »`.
- Visitor (not signed in): only « Mesurer depuis ici » and « Partager ce lieu » / « Partager ».
- No menu while a pin is being placed or while measuring: right click and long press do nothing new then.
- The right-button drag that turns the map opens no menu.
- The browser's own menu never shows on the map or on a pin.
- A short tap or click on a pin is unchanged: it opens its sheet.
- Opening the menu changes nothing else (selection, sheet, panel). It closes on a choice, Escape, a tap or click
  elsewhere (that tap keeps its usual effect), or a map move.
- Keyboard: focus on the first item when the menu opens; ArrowDown/ArrowUp move (wrapping), Enter chooses, Escape
  closes and gives focus back to the element focused before.
- Menu items are `role="menuitem"` buttons in a `role="menu"` element named by the label above; 44 px minimum
  height; 3 px orange focus outline (`var(--accent)`), white background, like the site's other popovers.
- The menu stays inside the map: it flips left or up near the right or bottom edge.
- `src/map/` is the only folder that imports MapLibre; `src/map/` and `src/pins/` never import each other (they
  meet in `App.tsx`); shared non-React code goes in `src/lib/`.
- Files ≤ 200 lines, functions ≤ 50 lines, complexity ≤ 10, ≤ 4 parameters, no `any`, no `as` except `as const`,
  one component per file named like the file, no French string in a component.
- Each task is one pull request: under 400 changed lines, `npm run check` green on its own, its e2e green on the
  three projects. Only one Playwright run at a time (fixed port 4173, shared local Supabase). Never
  `supabase db reset`; never touch data the tests did not create.

## Review Focus

1. A long press or right click on a pin opens only the pin menu, never the map menu as well (MapLibre listens on
   the container the markers live in): Task 3 test « opens only the pin menu on a pin ».
2. A menu asked near the right or bottom edge of a phone screen is fully visible: Task 1 unit tests of
   `menuPosition`.
3. A second right click elsewhere while a menu is open moves the menu to the new point instead of stacking two:
   Task 1 test « moves the menu to a second right click ».
4. A pin that disappears while its menu is open (deleted by someone else, filtered out): choosing an item does
   nothing and the menu closes. Task 3 unit tests: the board's pin callbacks ignore an unknown id.
5. « Modifier » from the menu while a form is open on another pin never replaces that form: Task 3 unit test of
   `editFromMenu` with an open editor.

---

### Task 1: The menu on the map, with « Ajouter une épingle »

**Files:**
- Create: `src/lib/menu-position.ts`, `src/lib/menu-position.test.ts`
- Create: `src/map/MapMenu.tsx`, `src/map/map-menu.css`, `src/map/MenuPoint.tsx`, `src/map/useMapMenu.ts`
- Modify: `src/map/usePlaceStart.ts` (rename to `src/map/usePressMenu.ts`), `src/map/useStartAfterRelease.ts`,
  `src/map/useMapWiring.ts`, `src/map/MapView.tsx`, `src/map/MapOverlays.tsx`, `src/i18n/fr.ts`
- Delete: `src/map/DroppedPin.tsx` and its `.dropped-pin` CSS
- Modify: `docs/architecture.md` (line « Un appui long ou un clic droit lance la pose d'une épingle. » becomes
  « Un appui long ou un clic droit ouvre un menu : ajouter, mesurer, partager ; sur une épingle : modifier,
  supprimer, mesurer, partager. »)
- Test: `e2e/pointer.ts`, `e2e/map-menu.spec.ts` (new), and every spec that used `pressAt` to start a placement
  (`e2e/edit.spec.ts`, `e2e/placement.spec.ts`, `e2e/create.spec.ts`, `e2e/map-tools.spec.ts`)

**Interfaces:**
- Produces, in `src/lib/menu-position.ts`:
  `type Size = { width: number; height: number }`;
  `menuPosition(at: { x: number; y: number }, menu: Size, map: Size): { left: number; top: number }` — the menu's
  top-left corner sits at `at`; if it would overflow the right edge it ends at `at.x` instead; same for the bottom
  edge; the result is never below 0.
- Produces, in `src/map/useMapMenu.ts`:
  `type MenuTarget = { kind: "point"; point: Wgs84 } | { kind: "pin"; pinId: string; point: Wgs84 }`;
  `type MenuRequest = { target: MenuTarget; at: { x: number; y: number } }` (`at` in pixels inside the map);
  `useMapMenu(): { request: MenuRequest | null; open: (request: MenuRequest) => void; close: () => void }`.
- Produces, in `src/map/MapMenu.tsx`:
  `type MenuItem = { label: string; onChoose: () => void }`;
  `MapMenu({ at, items, label, onClose }: { at: { x: number; y: number }; items: readonly MenuItem[]; label: string; onClose: () => void })`.
  Choosing an item calls `onClose()` then `item.onChoose()`.
- Produces, in `src/map/usePressMenu.ts`: `usePressMenu(onPress: (request: MenuRequest) => void, enabled: boolean): { props; held: Wgs84 | null }`
  — today's `usePlaceStart` with the press handed to `onPress` (point and pixel position) instead of starting a
  placement; `held` is today's `dropped`.
- `MapView` builds the items. For a `point` target in this task: « Ajouter une épingle » → `onPlaceStart(point)`
  when `onPlaceStart` is not `null`. A menu with no item is not opened.

- [ ] **Step 1: Write the failing unit tests** in `src/lib/menu-position.test.ts`:
  `menuPosition({x:10,y:20},{width:200,height:150},{width:390,height:700})` → `{left:10,top:20}`;
  `menuPosition({x:300,y:20},{width:200,height:150},{width:390,height:700})` → `{left:100,top:20}`;
  `menuPosition({x:10,y:650},{width:200,height:150},{width:390,height:700})` → `{left:10,top:500}`;
  `menuPosition({x:100,y:100},{width:200,height:150},{width:150,height:120})` → `{left:0,top:0}`.
- [ ] **Step 2: Run** `npx vitest run src/lib/menu-position.test.ts` — expected: FAIL (module not found).
- [ ] **Step 3: Implement `menuPosition`**, then run the test again — expected: PASS.
- [ ] **Step 4: Write the failing e2e** `e2e/map-menu.spec.ts`, on the three projects, as a signed-in diver
  (`openAsDiver`, `expectReadyAsDiver`, `LONG_PRESS_SPOTS` from `e2e/edit.spec.ts` helpers — move the shared ones
  to a helper file if needed):
  - « opens the menu with a long press or a right click »: `pressAt(page, spot)` → `getByRole("menu", { name: fr.mapMenu.pointLabel })`
    visible, first `menuitem` focused, `.menu-point` visible; on touch, `.menu-point` is visible while held (via
    `whileHeld`); no placement card yet.
  - « adds a pin from the menu »: menu → `menuitem` `fr.pins.add` → placement card; card position within 10 m of
    the spot; « Valider ici » → form position within 10 m.
  - « closes the menu »: Escape (desktop only) → menu gone and focus back on what had it; a tap or click on the
    map elsewhere → menu gone; a map drag (`dragMap`) → menu gone.
  - « moves the menu to a second right click » (desktop only): two right clicks at two spots → exactly one menu,
    near the second.
  - « moves through the menu with the keyboard » (desktop only): ArrowDown and ArrowUp move focus between items
    and wrap; Enter on `fr.pins.add` starts the placement.
  - « stays inside the map near the edge » (phone): long press 20 px from the right and bottom edges of the map →
    the menu's bounding box lies inside the map's.
- [ ] **Step 5: Change `e2e/pointer.ts`**: `pressAt` now opens the menu; add
  `pressToPlace(page, point, whileHeld?)` = `pressAt` then click the `menuitem` `fr.pins.add`. Every existing
  test that pressed to start a placement calls `pressToPlace`; `.dropped-pin` checks become `.menu-point`. The
  tests « places nothing when a long press is followed by a pan », « does not start a pin when the map is turned
  with the right button » and « ignores a long press or right click from a visitor » now also assert that no
  menu opens.
- [ ] **Step 6: Run** `npx playwright test e2e/map-menu.spec.ts` — expected: FAIL (no menu).
- [ ] **Step 7: Implement** `useMapMenu`, `usePressMenu`, `MapMenu`, `MenuPoint` (the dot at `held` during a
  touch press and at the request's point while a `point` menu is open, class `menu-point`), the wiring in
  `useMapWiring`/`MapView`/`MapOverlays` (menu closed by `onMoveStart` of the map, by `pointerdown` outside it,
  by Escape; `preventDefault` on the map's `contextmenu`), the `mapMenu` texts and the architecture line.
- [ ] **Step 8: Run** `npm run check`, then the full `npm run e2e` — expected: all green, 0 failed.
- [ ] **Step 9: Commit** « Open a menu on a right click or long press on the map ».

### Task 2: « Mesurer depuis ici » and « Partager ce lieu » on the map

**Files:**
- Move: `src/pins/share-or-copy.ts` and its test to `src/lib/` (imports in `src/pins/` follow)
- Modify: `src/lib/map-link.ts`, `src/lib/map-link.test.ts`, `src/map/MapView.tsx` (or a new
  `src/map/usePointItems.ts` if `MapView` grows past its limits), `src/i18n/fr.ts`
- Create: `src/map/PlaceShareStatus.tsx` (and its CSS rules in `src/map/map-menu.css`)
- Test: `e2e/map-menu.spec.ts`

**Interfaces:**
- Consumes: Task 1's `MenuItem`, `MenuRequest`, `useMapMenu`.
- Produces: `placeLink(origin: string, view: LinkedView): string` in `src/lib/map-link.ts` —
  `${origin}/${mapLinkSearch(view, null)}`.
- Point items, in this order: « Ajouter une épingle » (signed-in only), « Mesurer depuis ici », « Partager ce
  lieu ». « Mesurer depuis ici »: `measure.start()`, `measure.add(point)`, `onMeasureStart()` (the panel folds as
  with the measure button). « Partager ce lieu »: `shareOrCopy(fr.mapMenu.shareTitle, placeLink(origin, view))`
  with `view` = the pressed point, the map's current zoom and the current basemap; its status shows in
  `PlaceShareStatus` at the bottom of the map (same texts and same « select the link » behaviour as the pin
  sheet's `ShareStatus`), cleared by the next tap on the map, the next menu, or a map move.

- [ ] **Step 1: Write the failing unit test** in `src/lib/map-link.test.ts`:
  `placeLink("https://divercity.me", { lat: 46.95, lon: 6.85, zoom: 15.234, layer: "aerial" })` →
  `"https://divercity.me/?lat=46.95000&lon=6.85000&zoom=15.2&view=aerial"`.
- [ ] **Step 2: Run** `npx vitest run src/lib/map-link.test.ts` — expected: FAIL. Implement; expected: PASS.
- [ ] **Step 3: Write the failing e2e** in `e2e/map-menu.spec.ts`:
  - « measures from the pressed point »: menu → « Mesurer depuis ici » → measure bar shows one point; tap a
    second spot → a distance shows.
  - « shares the pressed place »: grant `clipboard-read`/`clipboard-write` on desktop; menu → « Partager ce
    lieu » → `fr.share.copied` shown; the clipboard link, opened in a new page, centres the map within 10 m of the
    pressed point (read with the existing view helpers). On phone/tablet, where `navigator.share` may exist,
    stub it with `page.addInitScript` to record its argument and assert the recorded URL instead.
  - « shows a visitor only measure and share »: signed out, menu items are exactly « Mesurer depuis ici » and
    « Partager ce lieu ».
  - « opens no menu while measuring or placing »: during a measure and during a placement, `pressAt` → no menu.
- [ ] **Step 4: Run** it — expected: FAIL. **Step 5: Implement** the items, the move of `share-or-copy`, the
  status and the texts (`mapMenu.measureFrom` « Mesurer depuis ici », `mapMenu.sharePlace` « Partager ce lieu »,
  `mapMenu.shareTitle` « DiverCity »).
- [ ] **Step 6: Run** `npm run check` and the full `npm run e2e` — expected: all green.
- [ ] **Step 7: Commit** « Measure from or share a point of the map from its menu ».

### Task 3: The menu on a pin: « Modifier », « Supprimer », « Mesurer depuis ici »

**Files:**
- Create: `src/map/PinMarker.tsx` (one marker, extracted from `src/map/MapMarkers.tsx`), `src/pins/menu-state.ts`,
  `src/pins/menu-state.test.ts`
- Modify: `src/map/MapMarkers.tsx`, `src/map/MapView.tsx`, `src/pins/usePinsPanel.ts`, `src/App.tsx`,
  `src/i18n/fr.ts`
- Test: `e2e/pin-menu.spec.ts` (new)

**Interfaces:**
- Consumes: Task 1's `MenuRequest` (`kind: "pin"`), `MapMenu`; Task 2's point items.
- Produces, in `src/pins/menu-state.ts`:
  `editFromMenu(state: PanelState, pin: Pin): PanelState` — `selectPin(state, pin)`; if that left a sheet open,
  `openEditor` on it (so the map comes to the pin and the form opens); with a form already open, exactly
  `selectPin`'s result (the `finishEditing` notice, form untouched).
  `askDeleteFromMenu(state: PanelState, pin: Pin): PanelState` — same guard, then `askDelete`.
- Produces, in `PinsBoard`: `editPin: ((id: string) => void) | null` and `askDeletePin: ((id: string) => void) | null`
  (`null` for a visitor); an unknown id does nothing.
- `MapView` gets `pinMenu: { onEdit: (id: string) => void; onAskDelete: (id: string) => void } | null`; `App.tsx`
  passes `board.editPin`/`board.askDeletePin`.
- `PinMarker` listens to the native `contextmenu` event of its element (`addEventListener` through a ref: React's
  root listener runs after MapLibre's, too late to stop it), calls `preventDefault()` and `stopPropagation()`,
  and opens the pin menu: at once for a mouse, at the finger's release for a touch (a finger that moves more than
  `FINGER_TOLERANCE_PX` cancels it). No pin menu while placing or measuring.
- Pin items, in this order: « Modifier », « Supprimer » (signed-in only), « Mesurer depuis ici » (from the pin's
  exact point, as Task 2).

- [ ] **Step 1: Write the failing unit tests** in `src/pins/menu-state.test.ts`: `editFromMenu` from the list →
  view `editor` for that pin, `open: true`, `focus.point` = the pin's point; with an editor open on another pin →
  same editor, `notice: "finishEditing"`; `askDeleteFromMenu` from the list → view `sheet` of that pin with
  `confirmingDelete: true`; with an editor open → `notice: "finishEditing"`, editor untouched.
- [ ] **Step 2: Run** `npx vitest run src/pins/menu-state.test.ts` — expected: FAIL. Implement; expected: PASS.
- [ ] **Step 3: Write the failing e2e** `e2e/pin-menu.spec.ts` (three projects; a test pin created through the
  e2e `testPins` fixture, reached on the map as `acceptance.spec.ts` does):
  - « opens only the pin menu on a pin »: right click / long press on the pin → `menu` named
    `fr.mapMenu.pinLabel(name)`, no menu named `pointLabel`, no browser menu, no sheet opened yet.
  - « keeps a short tap on a pin »: tap → the sheet opens, no menu.
  - « edits from the menu »: « Modifier » → the pin's form.
  - « asks before deleting from the menu »: « Supprimer » → the sheet with the deletion question; « Garder » →
    the pin stays.
  - « measures from a pin »: « Mesurer depuis ici » → one measure point at the pin; tap elsewhere → a distance.
  - « keeps an open form »: open another pin's form, then the menu's « Modifier » → `fr.pins.finishEditing`
    shown, the open form unchanged.
  - « shows a visitor only measure and share » on a pin: items exactly « Mesurer depuis ici » (« Partager »
    arrives in Task 4).
- [ ] **Step 4: Run** it — expected: FAIL. **Step 5: Implement** `PinMarker`, the pin items, the board callbacks
  and the wiring.
- [ ] **Step 6: Run** `npm run check` and the full `npm run e2e` — expected: all green.
- [ ] **Step 7: Commit** « Edit, delete or measure from a pin's menu ».

### Task 4: « Partager » on a pin

**Files:**
- Modify: `src/pins/useShare.ts`, `src/pins/PinSheet.tsx`, the components between `usePinsPanel` and `PinSheet`
  (`PinsPanel.tsx`, `PinsPanelBody.tsx`), `src/pins/usePinsPanel.ts`, `src/pins/menu-state.ts`,
  `src/map/MapView.tsx`, `src/App.tsx`, `src/i18n/fr.ts`
- Test: `src/pins/menu-state.test.ts`, `e2e/pin-menu.spec.ts`

**Interfaces:**
- `useShare` moves up to the board: `useShare(): { share: (pin: Pin) => void; statusOf: (pinId: string) => ShareStatus }`
  (the status still belongs to the pin it was made for). `PinSheet` receives `onShare: () => void` and
  `shareStatus: ShareStatus` instead of calling the hook.
- `openFromMenu(state: PanelState, pin: Pin): PanelState` in `src/pins/menu-state.ts` = `selectPin` (its guard
  included).
- `PinsBoard.sharePin: (id: string) => void` (visitors too): with a form open, only the `finishEditing` notice;
  otherwise the sheet opens and `share(pin)` runs in the same click handler (the system share sheet needs the
  user's gesture).
- `MapView` gets `onPinShare: (id: string) => void`; pin item « Partager » (`fr.mapMenu.share`) comes last, for
  everyone.

- [ ] **Step 1: Failing unit test**: `openFromMenu` with an editor open → `notice: "finishEditing"`, editor kept;
  from the list → sheet of the pin. Run — FAIL; implement — PASS.
- [ ] **Step 2: Failing e2e** in `e2e/pin-menu.spec.ts`: « shares a pin from the menu » (desktop clipboard,
  `navigator.share` stub on touch projects as in Task 2) → the pin's sheet is open, `fr.share.copied` shows in
  it, the link is `pinLink(origin, id)`; the visitor test now expects « Mesurer depuis ici » and « Partager ».
  The sheet's own « Copier le lien » still works (existing share tests green).
- [ ] **Step 3: Implement**, then `npm run check` and the full `npm run e2e` — expected: all green.
- [ ] **Step 4: Commit** « Share a pin from its menu ».
