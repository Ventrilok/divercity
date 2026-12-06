# Pose d'épingle « à la Google Maps » Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace tap-to-place with a fixed pin at the centre of the map that the diver slides the map under, started by a long press, a right click, « Ajouter une épingle » or « Déplacer »; draw every pin as a real pin whose tip is the exact position.

**Architecture:** `src/pins` keeps the placement state (`placing: "new" | "move" | null`) and asks the map to centre through the existing focus request. `src/map` draws the fixed pin and a card that reads the depth and LV95 position under the tip as the map moves; « Valider ici » reads the centre and calls the existing `onPlace`. MapLibre 6.21 already fires `contextmenu` for a right click (not after a right-drag rotation) and for a 500 ms one-finger touch, so one `onContextMenu` handler replaces the project's own long-press code.

**Tech Stack:** React 19, TypeScript strict, react-map-gl 8 / maplibre-gl 6.21, Vitest, Playwright (phone, tablet, desktop).

**Spec:** `docs/superpowers/specs/2026-12-06-pose-epingle-design.md`

## Global Constraints

- Files ≤ 200 lines, functions ≤ 50 lines, complexity ≤ 10, nesting ≤ 3, ≤ 4 parameters (eslint). Split, never disable a rule.
- No `any`; no `as` except `as const`; one component per file named like the file; a `useEffect` only syncs with the outside world.
- MapLibre and react-map-gl only in `src/map/`; `src/map/` imports neither `src/pins/` nor `src/data/`; `src/pins/` imports neither `src/map/` nor `src/auth/`; shared pure code in `src/lib/`.
- Every interface text in `src/i18n/fr.ts`, none in a component.
- Touch targets ≥ 44 px; keyboard focus outline `3px solid #f5a300`; « Source : Office fédéral de topographie swisstopo » stays visible and uncovered.
- No new dependency; no change under `supabase/`.
- Only a signed-in diver can place or move; for a visitor a long press or right click does nothing new.
- While measuring, a long press or right click places nothing.
- An open form blocks a new placement with `fr.pins.finishEditing`.
- On phone the pins list folds while adjusting and reopens on cancel (today's `startPlacing` / `cancelPlacing` behaviour).
- Provisional pin colour before a type is chosen: `#0b2545`.
- e2e: diver `a` does the on-screen gestures; `b` and `c` create pins through the API; never two Playwright runs at once. Each behaviour is tested on phone, tablet and desktop unless the gesture does not exist there.
- Commit messages in English, ending with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` (or the implementer's own model line).

## Review Focus

1. « Valider ici » pressed while the map still glides after a drag: the point taken is the centre at the press, and the form shows the same position as the card (Task 2 test).
2. The map area changes size when the phone list folds: the fixed pin is placed relative to the map area, not the window, so the tip stays on the map's centre (Task 2 test on phone).
3. Depth reads finishing out of order while the map moves: the card shows the read of the latest position only (Task 2 unit test on the latest-wins helper).
4. Pin over land or outside the bathymetry: card shows `fr.readout.noDepth`, « Valider ici » still opens the form with an empty depth (Task 2 test).
5. Keyboard only: focus lands on « Valider ici »; Tab back to the map, arrow keys slide it under the pin, Escape cancels (Task 2 test, desktop).

---

### Task 1: Pins drawn as pins

**Files:**
- Modify: `src/map/MapMarkers.tsx`, `src/map/map.css` (`.pin-marker*` rules)
- Test: `e2e/markers.spec.ts`

**Interfaces:**
- Produces: the marker button keeps class `pin-marker`, its `aria-label`, `data-selected` and the name label; the coloured shape inside it has class `pin-marker-shape` (replaces `pin-marker-dot`). The marker is anchored `bottom`: the bottom-centre of the `.pin-marker` box is the pin's position. Task 2 reuses the shape's look for the fixed pin.

- [ ] **Step 1: Change the position test in `e2e/markers.spec.ts`** — in the test that compares a marker with `screenPosition(SPOTS.marker[size], …)`, assert the tip instead of the centre:

```ts
expect(Math.abs(box.x + box.width / 2 - expected.x)).toBeLessThanOrEqual(3);
expect(Math.abs(box.y + box.height - expected.y)).toBeLessThanOrEqual(3);
```

and in the stacking test replace `.pin-marker-dot` by `.pin-marker-shape`.

- [ ] **Step 2: Run it, see it fail** — `npx playwright test e2e/markers.spec.ts` → the tip assertion fails (the dot is centred).

- [ ] **Step 3: Draw the pin** — `anchor="bottom"`; inside the 44 px-wide button an inline SVG teardrop (`className="pin-marker-shape"`, `aria-hidden="true"`), filled with the type colour, 2 px white outline, the same drop shadow as today, its tip at the bottom-centre of the button. About 26 × 34 px, about 34 × 44 px when `data-selected="true"`; the button is at least 44 px tall. The name label stays beside the shape.

- [ ] **Step 4: Run** `npx playwright test e2e/markers.spec.ts e2e/measure.spec.ts e2e/filters.spec.ts` → PASS; `npm run check` → PASS.

- [ ] **Step 5: Commit** — « Draw pins as pins whose tip marks the position ».

---

### Task 2: Slide the map under a fixed pin

**Files:**
- Create: `src/map/PlacementPin.tsx`, `src/map/PlacementCard.tsx`, `src/map/useCentreReading.ts`, `src/map/latest-only.ts` + `src/map/latest-only.test.ts`
- Modify: `src/map/usePlacement.ts`, `src/map/useMapClick.ts`, `src/map/MapOverlays.tsx`, `src/map/MapView.tsx`, `src/map/placement.css`, `src/pins/panel-state.ts`, `src/pins/markers.ts`, `src/pins/usePinsPanel.ts`, `src/i18n/fr.ts`
- Delete: `src/map/PlacementBar.tsx`
- Test: `e2e/placement.ts`, `e2e/pointer.ts`, `e2e/placement.spec.ts`, `e2e/create.spec.ts`, `e2e/edit.spec.ts` (move tests), `src/pins/panel-state*.test.ts`, `src/pins/markers.test.ts` (create if absent)

**Interfaces:**
- Consumes: `pin-marker-shape` look from Task 1.
- Produces:
  - `fr.placement = { label: "Pose d'une épingle", prompt: "Faites glisser la carte pour amener la pointe au bon endroit.", confirm: "Valider ici", cancel: "Annuler" }` (`centre` removed).
  - `latestOnly<T>(): (work: Promise<T>) => Promise<T | typeof STALE>` and `export const STALE: unique symbol` in `src/map/latest-only.ts`: each call supersedes the previous ones; a superseded promise resolves to `STALE`.
  - `type CentreReading = { point: Wgs84; depthM: number | null }`; `useCentreReading(mapRef: RefObject<MapRef | null>, active: boolean): CentreReading | null` — while `active`, the map centre on activation and after every `move` event, depth from `readBoudryDepth` through `latestOnly`; `null` when inactive.
  - `PlacementCard({ reading, onConfirm, onCancel }: { reading: CentreReading | null; onConfirm: () => void; onCancel: () => void })` — `<section className="placement-card" aria-label={fr.placement.label}>` with the prompt, `fr.readout.depth` + depth (`formatDepthM`, or `fr.readout.noDepth`), `fr.readout.coordinates` + `formatLv95(wgs84ToLv95(point))`, buttons « Annuler » and « Valider ici »; focus moves to « Valider ici » on mount.
  - `PlacementPin()` — `aria-hidden`, absolutely positioned in the map area with its tip on the exact centre, colour `#0b2545`, white outline; `pointer-events: none`.
  - `startPlacing(state, "move")` also sets `focus: { point: <the editor draft point>, key: previous key + 1 }`; `startPlacing(state, "new")` leaves `focus` unchanged.
  - `pinMarkers(pins, selectedId, draft, placing: "new" | "move" | null)`: while `placing === "move"`, the draft's marker (edited pin or new-pin draft) is left out.
  - `MapView` props unchanged (`placing`, `onPlace`, `onPlacingCancel`); `usePlacement` returns `{ placeAtCentre }` only.
  - e2e helpers: `startPlacement(page): Promise<Locator>` returns the card (waits for it and for the map to fill the area, as today); `confirmPlacement(page): Promise<void>` presses « Valider ici » and waits for the form; `dragMap(page, dx: number, dy: number): Promise<void>` in `e2e/pointer.ts` — mouse drag on desktop, CDP touch sequence (`Input.dispatchTouchEvent`, as `longPressAt` does) on touch projects, moving in ≥ 10 steps and holding still 250 ms before release so MapLibre adds no inertia; `cardPosition(page): Promise<Lv95>` reads the card's LV95.

- [ ] **Step 1: Unit tests** —
  - `latest-only.test.ts`: « keeps only the newest of overlapping reads » (two deferred promises resolved in reverse order: first resolves to `STALE`, second to its value); « passes a lone read through ».
  - panel-state: « centres the map on the draft when a move starts » (`startPlacing(editorState, "move").focus?.point` equals the draft point and the key grew); « leaves the map still when a new pin starts » (`focus` unchanged).
  - markers: « hides the moved pin's marker while it is being placed » (`pinMarkers([...pins], null, draftOfPin, "move")` has no marker with that id; with `null` it has).

- [ ] **Step 2: Rewrite the e2e** (three sizes unless stated):
  - `placement.spec.ts`:
    - « places a new pin under the centre pin » — `page.goto(viewLink(viewAt(spot, 16)))`, `startPlacement`, the card shows a depth and an LV95 within 10 m of `spot`; the pin (`.placement-pin`) tip is within 3 px of the map-area centre; `confirmPlacement`; `formPosition` within 10 m of `spot`; heading `fr.editor.newTitle` focused.
    - « slides the map under the pin » — after `startPlacement`, `dragMap(page, -80, 0)`; `cardPosition` moved east by more than 20 m; `confirmPlacement`; `formPosition` within 2 m of the last `cardPosition` (Review Focus 1).
    - « keeps the tip on the centre when the list folds » — phone only: open the list first, then « Ajouter une épingle »; once the card is visible, the tip is within 3 px of the map-area centre (Review Focus 2).
    - « shows no depth off the bathymetry and still opens the form » — view centred on land (`BOUDRY` shore, a point outside the depth tiles); card shows `fr.readout.noDepth`; form opens with an empty depth (Review Focus 4).
    - « places nothing and reads no depth on a tap » — during adjustment `tapAt` a spot: no `.tap-marker`, card still visible, no form.
    - « places a new pin over an existing marker » — view centred on a pin created by `b`; `dragMap` starting on that marker moves the map (markers let the drag through); `confirmPlacement` works.
    - « cancels with Annuler » and « cancels with Escape » — card and pin gone, no draft marker, list reopened on phone, focus back on « Ajouter une épingle ».
    - « moves the map with the keyboard under the pin » — desktop: focus on « Valider ici » at start; focus the canvas, `ArrowRight`; `cardPosition` moved east; Tab to « Valider ici », Enter; form opens (Review Focus 5).
    - Keep « ignores a depth read that ends after the placement was cancelled » with « Valider ici » in place of the tap, and « offers no placement to a visitor ».
  - `create.spec.ts`: replace `startPlacement` + `tapAt` by a view link centred on the spot + `startPlacement` + `confirmPlacement`.
  - `edit.spec.ts` move tests: `moveTo` presses « Déplacer », waits for the card, checks the original marker is hidden, `dragMap` by the pixel offset from `screenPosition(spot, map, startOf(spot))` to the map centre, `confirmPlacement`; the existing assertions (within 10 m, depth re-read, measured depth kept) stay.

- [ ] **Step 3: Run them, see them fail** — `npm run test` (unit) and `npx playwright test e2e/placement.spec.ts` → FAIL (no card, no `latestOnly`).

- [ ] **Step 4: Implement** — the Interfaces above; `useMapClick` does nothing while `placing`; `MapOverlays` renders `PlacementPin` + `PlacementCard` while placing, in place of `PlacementBar`; `placement.css` keeps the markers' `pointer-events: none` during placement (selector on `.placement-card`), drops the bar and crosshair rules, puts the card at the bottom of the map area (above the list toggle on phone, clear of the swisstopo mention and the zoom and position buttons — check with `expectClearAtEverySize` from `e2e/layout.ts`); `usePlacement` keeps Escape and the request counter; `usePinsPanel` passes `state.placing` to `pinMarkers`; delete `PlacementBar.tsx`.

- [ ] **Step 5: Run** the unit tests, `npx playwright test e2e/placement.spec.ts e2e/create.spec.ts e2e/edit.spec.ts e2e/markers.spec.ts` → PASS; `npm run check` → PASS.

- [ ] **Step 6: Commit** — « Slide the map under a fixed pin to place it ».

---

### Task 3: Long press and right click start a placement

**Files:**
- Modify: `src/map/MapView.tsx`, `src/pins/panel-state.ts`, `src/pins/panel-actions.ts`, `src/pins/usePinsPanel.ts`, `src/App.tsx`
- Delete: `src/map/useLongPress.ts`, `src/map/long-press.ts`, `src/map/long-press.test.ts`
- Test: `e2e/edit.spec.ts` (long-press tests), `e2e/spots.ts` (`LONG_PRESS_SPOTS` gains a desktop spot), `src/pins/panel-state*.test.ts`

**Interfaces:**
- Consumes: Task 2's placement (`placing`, card, `startPlacing`).
- Produces:
  - `startPlacingAt(state: PanelState, point: Wgs84): PanelState` — with a form open: `{ ...state, notice: "finishEditing", open: true }` and no focus change; otherwise `startPlacing(state, "new")` plus `focus: { point, key: previous key + 1 }`.
  - `usePinsPanel` returns `placeStart: ((point: Wgs84) => void) | null` — `null` for a visitor.
  - `MapView` prop `onPlaceStart: ((point: Wgs84) => void) | null`; `onContextMenu` calls it with the event point when it is not null, not `placing` and not `measure.active`; when it is null the prop is not set (the browser keeps its menu for visitors).

- [ ] **Step 1: Unit tests** — panel-state: « starts a new pin at a pressed point and centres the map there »; « refuses a pressed point while a form is open » (notice `finishEditing`, `placing` stays `null`, `focus` unchanged).

- [ ] **Step 2: e2e in `edit.spec.ts`**, replacing the three long-press tests:
  - « starts a pin with a long press » — phone and tablet, `longPressAt(page, spot)`: the card appears, and once the map has stopped the card's LV95 is within 10 m of `spot`; `confirmPlacement`; form within 10 m.
  - « starts a pin with a right click » — desktop, `page.mouse.click(x, y, { button: "right" })` on `spot`: same assertions.
  - « does not start a pin when the map is turned with the right button » — desktop: right button down, move 120 px, up: no card.
  - « ignores a long press or right click from a visitor » — no card, no form.
  - « keeps the form when a pin is pressed while one is open » — form open, long press (touch) or right click (desktop): `fr.pins.finishEditing` shown, no card.
  - In `measure.spec.ts`: « places nothing on a long press while measuring » — phone: measure active, `longPressAt`: no card, measure bar still there.

- [ ] **Step 3: Run, see them fail** — `npx playwright test e2e/edit.spec.ts` → FAIL.

- [ ] **Step 4: Implement** — the Interfaces above; remove `useLongPress` and `long-press.ts` with its test (MapLibre's `contextmenu` covers both gestures); `App` passes `onPlaceStart={board.placeStart}`.

- [ ] **Step 5: Run** `npx playwright test e2e/edit.spec.ts e2e/measure.spec.ts e2e/placement.spec.ts` → PASS; `npm run check` → PASS; then the full `npm run e2e` → 0 failed.

- [ ] **Step 6: Commit** — « Start a pin with a long press or a right click ».
