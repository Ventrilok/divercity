# Étape 5, outils de repérage : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un lien ouvre la carte sur une épingle ou une vue. On mesure la distance et le cap magnétique entre deux
points, à plat et le long du fond. La position GPS s'affiche, sur téléphone, tablette et ordinateur.

**Architecture:**
- **`src/lib/`** : les calculs sont des fonctions pures : distance et cap sur l'ellipsoïde, déclinaison, trajet le
  long du fond, liens.
- **`src/map/`** :
  - le mode « Mesurer » et le contrôle de position ;
  - la vue de départ ;
  - le signal de chaque déplacement de la carte.
- **`src/pins/`** : l'épingle demandée par un lien et « Partager ».
- **`src/links/`** : la mise à jour de l'adresse.
- **`src/App.tsx`** : il relie le tout.

**Tech Stack:** React 19, react-map-gl 8 (MapLibre), Vitest, Playwright (Chromium). Aucune dépendance nouvelle.

**Spec:** `docs/superpowers/specs/2026-12-05-etape-5-reperage-design.md`

## Global Constraints

- **Langues.**
  - Code, identifiants, commentaires et messages de commit en anglais.
  - Textes de l'interface en français, en vouvoyant, seulement dans `src/i18n/fr.ts`. Une espace insécable,
    écrite ` `, précède « : », « ; », « ? » et « ! ».
  - Documentation et descriptions de demande de fusion en français.
- **Limites dans `src/`, tests compris (ESLint) :**
  - 200 lignes par fichier, 50 par fonction ;
  - complexité 10, imbrication 3, 4 paramètres.
- **Typage et règles.**
  - Pas de `any`, pas de `as` (`as const` et `satisfies` permis).
  - Aucune règle ni aucun test désactivé.
- **Composants et effets.**
  - Un composant par fichier.
  - Un `useEffect` ne sert qu'à se synchroniser avec l'extérieur : carte, adresse, focus, minuterie. Jamais à
    calculer une valeur.
- **Frontières.**
  - MapLibre, react-map-gl et pmtiles seulement dans `src/map/`.
  - `@supabase/supabase-js` seulement dans `src/data/`.
  - `src/pins/` n'importe ni `src/map/` ni `src/auth/`.
  - `src/map/` n'importe ni `src/pins/` ni `src/data/`.
  - `src/links/` n'importe que `src/lib/`.
  - `src/lib/` n'importe aucun dossier de fonctionnalité.
  - Un type échangé entre deux dossiers est écrit des deux côtés, de même forme.
- **Interdits.** Aucune dépendance nouvelle, aucune migration, aucun fichier modifié dans `supabase/`.
- **Calculs, valeurs du spec :**
  - ellipsoïde WGS84 : `a = 6378137`, `f = 1 / 298.257223563` ;
  - déclinaison : 3,146° est au 1er janvier 2026, plus 7,7′ par an (0,12833° par an), année de 365,25 jours ;
  - cap magnétique : cap géographique moins la déclinaison, ramené dans [0, 360) ;
  - arrondis : distances au mètre, caps au degré ; sous 1 m, aucun cap ;
  - échantillonnage le long du fond : un segment par mètre entamé, au plus 2 000 segments.
- **Liens.**
  - Format : `?lat=…&lon=…&zoom=…&view=…&pin=…`.
  - Précision : latitude et longitude à 5 décimales, zoom à 1.
  - `view` vaut `bathymetry`, `aerial` ou `national`.
  - Le lien de « Partager » est `<origine>/?pin=<id>`.
  - L'adresse est réécrite avec `history.replaceState`, en gardant le fragment (`#…`). Rien n'est écrit au premier
    affichage.
- **Mise en page et accessibilité.**
  - Cibles tactiles de 44 px au moins.
  - Contour de focus de 3 px `#f5a300`.
  - Trait de mesure bleu foncé `#0b2545` bordé de blanc.
  - La mention « Source : Office fédéral de topographie swisstopo » reste visible.
- **Tests de bout en bout.**
  - La pile locale doit tourner (`supabase start`) et `.env.local` doit exister.
  - Le plongeur `a` fait les gestes à l'écran, le plongeur `b` crée les épingles par l'API.
  - Chaque test supprime ses épingles, même en échec (fixture `testPins`).
  - Les points viennent de `e2e/spots.ts`.
  - Une épingle de test porte un nom qui finit par `<taille> <13 chiffres>`, pour le nettoyage.
  - Les écritures sont limitées à 60 par compte et par 10 minutes : jamais deux exécutions en même temps.
- **Fin de chaque tâche.** Lancer `npm run check`, puis `npm run e2e` complet. Un test qui échoue se corrige ou se
  discute ; il ne se désactive pas.
- **Demandes de fusion et commits.**
  - Chaque demande de fusion reste sous 400 lignes modifiées.
  - Commits terminés par `Co-Authored-By: <modèle> <noreply@anthropic.com>`.
  - Descriptions de demande de fusion terminées par `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.

## Review Focus

1. **Lien aux paramètres incomplets ou faux** (`zoom=abc`, `lat=91`, `view=sonar`, `pin=1`) : vue par défaut,
   aucune erreur. Tests unitaires à la tâche 2, test de bout en bout « ignores a broken link ».
2. **Trajet en partie hors des données** (rive, bord du modèle) : longueur le long du fond « inconnue », jamais un
   nombre. Test unitaire à la tâche 1, test de bout en bout P → Q à la tâche 4.
3. **Deux touchers au même point** : « 0 m », pas de cap, jamais « NaN ». Tests unitaires à la tâche 1.
4. **Réécriture de l'adresse** : elle ne touche pas au fragment, où arrive le retour du lien de connexion. Test de
   bout en bout « keeps the fragment » à la tâche 2.
5. **Lien vers une épingle supprimée ou inconnue** : message dans le panneau déplié, jamais une fiche vide. Tests
   unitaires et de bout en bout à la tâche 5.

## Demandes de fusion

La demande de conception (`step-5-design` : spec et plan) est fusionnée d'abord. Ensuite, chaque tâche part de
`main` à jour, après la fusion de la précédente.

| Demande | Branche | Tâche |
| --- | --- | --- |
| 5a | `step-5a-calculations` | 1 |
| 5b | `step-5b-view-links` | 2 |
| 5c | `step-5c-measure` | 3 |
| 5d | `step-5d-along-bottom` | 4 |
| 5e | `step-5e-pin-links` | 5 |
| 5f | `step-5f-position` | 6 |

---

### Task 1: Calculs de distance, de cap et de fond

**Files:**
- Create: `src/lib/geodesy.ts`, `src/lib/declination.ts`, `src/lib/measure.ts`, `src/lib/along-bottom.ts`
- Modify: `src/lib/format.ts`
- Test: `src/lib/geodesy.test.ts`, `src/lib/declination.test.ts`, `src/lib/measure.test.ts`,
  `src/lib/along-bottom.test.ts`, `src/lib/format.test.ts`

**Interfaces:**
- Consumes: `Wgs84`, `lv95ToWgs84` (`src/lib/coords.ts`).
- Produces:
  - `distanceM(from: Wgs84, to: Wgs84): number` ;
  - `bearingDeg(from: Wgs84, to: Wgs84): number`, cap géographique dans [0, 360) ;
  - `declinationDeg(at: Date): number` ;
  - `magneticBearingDeg(trueDeg: number, at: Date): number` ;
  - `type Measurement = { flatM: number; magneticDeg: number | null; returnDeg: number | null }` ;
  - `measureBetween(from: Wgs84, to: Wgs84, at: Date): Measurement` ;
  - `samplePoints(from: Wgs84, to: Wgs84): Wgs84[]` ;
  - `alongBottomM(points: readonly Wgs84[], depthsM: readonly (number | null)[]): number | null` ;
  - `formatDistanceM(distanceM: number): string` et `formatBearingDeg(bearingDeg: number): string`.

- [ ] **Step 1: Write the failing tests.**

`geodesy.test.ts`. Les points viennent de `lv95ToWgs84`. Les valeurs attendues sont celles de Vincenty, données
par le spec :

```ts
const A = lv95ToWgs84({ e: 2_557_240, n: 1_201_120 });
const B = lv95ToWgs84({ e: 2_557_300, n: 1_201_200 });
const P = lv95ToWgs84({ e: 2_556_700, n: 1_199_300 });
const Q = lv95ToWgs84({ e: 2_557_000, n: 1_199_300 });
const S1 = lv95ToWgs84({ e: 2_557_000, n: 1_199_500 });
const S2 = lv95ToWgs84({ e: 2_557_400, n: 1_199_800 });

test("matches swisstopo's 500 m between two LV95 points", () => {
  expect(distanceM(S1, S2)).toBeCloseTo(499.995, 2);
  expect(bearingDeg(S1, S2)).toBeCloseTo(52.718, 2);
});
test("matches the ellipsoid on the measure test pairs", () => {
  expect(distanceM(A, B)).toBeCloseTo(99.999, 2);
  expect(bearingDeg(A, B)).toBeCloseTo(36.46, 2);
  expect(distanceM(P, Q)).toBeCloseTo(299.997, 2);
  expect(bearingDeg(P, Q)).toBeCloseTo(89.585, 2);
});
test("gives the opposite bearing on the way back", () => {
  expect(bearingDeg(B, A)).toBeCloseTo((bearingDeg(A, B) + 180) % 360, 2);
});
test("writes north as 0 and west as 270", () => {
  expect(bearingDeg({ lat: 46.95, lon: 6.87 }, { lat: 46.96, lon: 6.87 })).toBe(0);
  expect(bearingDeg({ lat: 46.95, lon: 6.88 }, { lat: 46.95, lon: 6.87 })).toBeCloseTo(270, 6);
});
```

`declination.test.ts` :

```ts
test("starts from the 2026 model value", () => {
  expect(declinationDeg(new Date(Date.UTC(2026, 0, 1)))).toBeCloseTo(3.146, 3);
});
test("drifts east as the model says", () => {
  expect(declinationDeg(new Date(Date.UTC(2030, 0, 1)))).toBeCloseTo(3.658, 2);
});
test("turns a true bearing into a magnetic one, kept between 0 and 360", () => {
  expect(magneticBearingDeg(36.4596, new Date(Date.UTC(2026, 11, 5)))).toBeCloseTo(33.195, 2);
  expect(magneticBearingDeg(1, new Date(Date.UTC(2026, 0, 1)))).toBeCloseTo(357.854, 3);
});
```

`measure.test.ts` :

```ts
const DEC_2026 = new Date(Date.UTC(2026, 11, 5));
test("measures the flat distance and the magnetic bearings", () => {
  const { flatM, magneticDeg, returnDeg } = measureBetween(A, B, DEC_2026);
  expect(flatM).toBeCloseTo(99.999, 2);
  expect(Math.round(magneticDeg ?? -1)).toBe(33);
  expect(Math.round(returnDeg ?? -1)).toBe(213);
});
test("gives no bearing under one metre", () => {
  expect(measureBetween(A, A, DEC_2026)).toEqual({ flatM: 0, magneticDeg: null, returnDeg: null });
  const near = { lat: A.lat + 0.000004, lon: A.lon };
  expect(measureBetween(A, near, DEC_2026).magneticDeg).toBeNull();
});
```

`along-bottom.test.ts` :

```ts
test("samples about every metre, both ends included", () => {
  const points = samplePoints(A, B);
  expect(points).toHaveLength(101);
  expect(points[0]).toEqual(A);
  expect(points.at(-1)).toEqual(B);
});
test("never takes more than 2 001 points", () => {
  expect(samplePoints(S1, { lat: S1.lat + 0.05, lon: S1.lon })).toHaveLength(2001);
});
test("keeps two points for a single spot", () => {
  expect(samplePoints(A, A)).toHaveLength(2);
});
test("equals the flat distance over a flat bottom", () => {
  const points = samplePoints(A, B);
  expect(alongBottomM(points, points.map(() => 10))).toBeCloseTo(distanceM(A, B), 6);
});
test("follows a regular slope", () => {
  const points = samplePoints(A, B);
  const depths = points.map((_, index) => (100 * index) / (points.length - 1));
  expect(alongBottomM(points, depths)).toBeCloseTo(Math.hypot(distanceM(A, B), 100), 2);
});
test("is unknown as soon as one point has no depth", () => {
  const points = samplePoints(A, B);
  expect(alongBottomM(points, points.map((_, index) => (index === 50 ? null : 10)))).toBeNull();
});
```

`format.test.ts`, en plus des tests existants :

```ts
test("writes a distance to the metre", () => {
  expect(formatDistanceM(99.999)).toBe("100 m");
  expect(formatDistanceM(1203.6)).toBe("1'204 m");
});
test("writes a bearing to the degree", () => {
  expect(formatBearingDeg(33.19)).toBe("33°");
  expect(formatBearingDeg(359.6)).toBe("0°");
});
```

- [ ] **Step 2: Run the tests and see them fail.** Run
  `npm run test -- src/lib/geodesy.test.ts src/lib/declination.test.ts src/lib/measure.test.ts src/lib/along-bottom.test.ts src/lib/format.test.ts`.
  Expected: FAIL, the modules or exports do not exist.

- [ ] **Step 3: Implement `src/lib/geodesy.ts`.** Use a local plane on the ellipsoid, at the mean latitude
  `φm` of the two points:
  - `e² = f(2 − f)`, `W = √(1 − e² sin² φm)` ;
  - `M = a(1 − e²) / W³`, `N = a / W` ;
  - `dN = M · Δφ` and `dE = N · cos φm · Δλ`, angles in radians ;
  - distance `hypot(dE, dN)` ;
  - cap `(atan2(dE, dN)` in degrees `+ 360) % 360`.
  One comment says why: at Boudry this matches geographiclib, which map.geo.admin.ch uses, to the millimetre.

- [ ] **Step 4: Implement `src/lib/declination.ts`.**
  - Constants with their source in a comment: `DECLINATION_2026_DEG = 3.146` (WMM2025, British Geological Survey,
    46.9524 N 6.8738 E, 1 January 2026) and `DRIFT_DEG_PER_YEAR = 7.7 / 60`.
  - Years count from `Date.UTC(2026, 0, 1)` in days of 365.25.
  - `magneticBearingDeg` returns `((trueDeg − declination) % 360 + 360) % 360`.

- [ ] **Step 5: Implement `src/lib/measure.ts`.** `measureBetween` gives `flatM = distanceM`. Under 1 m, both
  bearings are `null`. Otherwise `magneticDeg = magneticBearingDeg(bearingDeg(from, to), at)` and
  `returnDeg = (magneticDeg + 180) % 360`.

- [ ] **Step 6: Implement `src/lib/along-bottom.ts`.**
  - `samplePoints` cuts the line into `min(2000, max(1, ceil(distanceM(from, to))))` segments, by linear
    interpolation of latitude and longitude. Both ends are the given objects.
  - `alongBottomM` returns `null` if any depth is `null`. Otherwise it sums, over consecutive points,
    `hypot(distanceM(p[i], p[i + 1]), depth[i + 1] − depth[i])`.

- [ ] **Step 7: Add the two formatters to `src/lib/format.ts`.**
  - `formatDistanceM` rounds to the metre with the existing thousands separator, plus `" m"`.
  - `formatBearingDeg` rounds to the degree, writes 360 as 0, and adds `"°"`.

- [ ] **Step 8: Run the tests and see them pass.** Same command as step 2, then `npm run check`. Expected: PASS.

- [ ] **Step 9: Commit** « Compute distances, bearings and the length along the bottom ».

---

### Task 2: Liens de vue et adresse tenue à jour

**Files:**
- Create: `src/lib/map-link.ts`, `src/lib/map-link.test.ts`, `src/links/useAddressBar.ts`, `e2e/links.spec.ts`
- Modify: `src/map/MapView.tsx`, `src/App.tsx`, `e2e/pointer.ts`, `CLAUDE.md` (rubrique « Structure » : une ligne pour
  `src/links/`)

**Interfaces:**
- Produces, in `src/lib/map-link.ts` :
  - `type MapLayer = "bathymetry" | "aerial" | "national"` ;
  - `type MapCamera = { lat: number; lon: number; zoom: number }` ;
  - `type LinkedView = MapCamera & { layer: MapLayer }` ;
  - `type MapLink = { camera: MapCamera | null; layer: MapLayer; pinId: string | null }` ;
  - `readMapLink(search: string): MapLink` ;
  - `mapLinkSearch(view: LinkedView, pinId: string | null): string` ;
  - `pinLink(origin: string, pinId: string): string`.
- Produces, in `src/links/useAddressBar.ts` : `useAddressBar(view: LinkedView | null, pinId: string | null): void`.
- Produces, in `src/map/MapView.tsx`, new props typed with `src/lib/map-link.ts` :
  - `initialCamera: MapCamera | null` ;
  - `initialLayer: MapLayer` ;
  - `onViewChange: (view: LinkedView) => void`.
- Produces, in `e2e/pointer.ts` :
  - `type MapViewAt = { centre: Wgs84; zoom: number }` ;
  - `viewAt(centre: Lv95, zoom: number): MapViewAt`, centre rounded to 5 decimals like a link ;
  - `viewLink(at: MapViewAt, layer?: string): string` ;
  - `tapInView(page: Page, point: Lv95, at: MapViewAt): Promise<void>`.
  `worldPosition` takes the zoom. `screenPosition` keeps its signature and uses `BOUDRY.zoom`. `tapInView` works
  from `at.centre` and `at.zoom` directly: converting the centre back to LV95 would add up to a metre of error.

- [ ] **Step 1: Write the failing unit tests**, in `src/lib/map-link.test.ts` :

```ts
const PIN = "6f1c2b8e-3d4a-4e5f-9a0b-1c2d3e4f5a6b";
test("reads a view link", () => {
  expect(readMapLink("?lat=46.95239&lon=6.87377&zoom=15.2&view=aerial")).toEqual({
    camera: { lat: 46.95239, lon: 6.87377, zoom: 15.2 },
    layer: "aerial",
    pinId: null,
  });
});
test.each(["?lat=46.95&lon=6.87", "?lat=91&lon=6.87&zoom=15", "?lat=46.95&lon=6.87&zoom=abc", "?lat=&lon=6.87&zoom=15"])(
  "ignores the camera of %s",
  (search) => expect(readMapLink(search).camera).toBeNull(),
);
test("falls back to the bathymetry for an unknown view", () => {
  expect(readMapLink("?view=sonar").layer).toBe("bathymetry");
});
test("keeps a pin id and drops anything else", () => {
  expect(readMapLink(`?pin=${PIN}`).pinId).toBe(PIN);
  expect(readMapLink("?pin=1").pinId).toBeNull();
});
test("writes a rounded view, with the open pin", () => {
  const view = { lat: 46.952388123, lon: 6.873768456, zoom: 15.26, layer: "national" } as const;
  expect(mapLinkSearch(view, null)).toBe("?lat=46.95239&lon=6.87377&zoom=15.3&view=national");
  expect(mapLinkSearch(view, PIN)).toBe(`?lat=46.95239&lon=6.87377&zoom=15.3&view=national&pin=${PIN}`);
});
test("reads back what it writes", () => {
  const view = { lat: 46.95239, lon: 6.87377, zoom: 17, layer: "aerial" } as const;
  expect(readMapLink(mapLinkSearch(view, PIN))).toEqual({
    camera: { lat: 46.95239, lon: 6.87377, zoom: 17 },
    layer: "aerial",
    pinId: PIN,
  });
});
test("links a pin from the site's origin", () => {
  expect(pinLink("https://divercity.me", PIN)).toBe(`https://divercity.me/?pin=${PIN}`);
});
```

- [ ] **Step 2: Run them and see them fail.** Run `npm run test -- src/lib/map-link.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/map-link.ts`.**
  - `readMapLink` uses `URLSearchParams`.
  - Each number must be present, non-empty and finite: latitude in [−90, 90], longitude in [−180, 180], zoom in
    [0, 24]. If one fails, `camera` is `null`.
  - The pin id must match a UUID (8-4-4-4-12 hexadecimal digits, case ignored).
  - `mapLinkSearch` writes with `toFixed(5)` and `toFixed(1)`.

- [ ] **Step 4: Run the unit tests and see them pass.**

- [ ] **Step 5: Write the failing end-to-end tests**, in `e2e/links.spec.ts`. Each test runs on the three sizes.
  Use `C = { e: 2_557_270, n: 1_201_160 }` and `at = viewAt(C, 17)`.
  - **`opens the view a link names`** :
    - open `viewLink(at, "aerial")` ;
    - « Photo aérienne » is checked ;
    - `tapInView` on the point 40 m east of `C`, `{ e: 2_557_310, n: 1_201_160 }` ;
    - read the position in the readout with `readLv95` : `e` within 3 m of 2 557 310 and `n` within 3 m of
      1 201 160.
    Centre and zoom are right only if the tap lands there.
  - **`keeps the address in step with the map`** :
    - open `/` ;
    - focus the map canvas and press `ArrowRight` ;
    - expect the address to match `/\?lat=\d+\.\d{5}&lon=\d+\.\d{5}&zoom=14\.0&view=bathymetry$/` ;
    - click « Carte nationale » : the address ends with `view=national` ;
    - reload : « Carte nationale » is checked.
  - **`ignores a broken link`** :
    - open `/?lat=91&lon=6.87&zoom=abc&view=sonar` ;
    - « Bathymétrie » is checked, and the address still holds `lat=91` : nothing is written at first display ;
    - focus the map canvas and press `ArrowRight`, which pans east without changing the latitude ;
    - the address matches `/\?lat=46\.95239&lon=\d+\.\d{5}&zoom=14\.0&view=bathymetry$/` : the default view
      applied, and the first write replaced the broken link.
    No tap here: other tests may have a pin near the centre of the initial view.
  - **`keeps the fragment`** :
    - open `viewLink(at) + "#keep"` ;
    - pan with `ArrowRight` ;
    - the address changes and still ends with `#keep`.

- [ ] **Step 6: Run them and see them fail.** Run `npx playwright test e2e/links.spec.ts`. Expected: FAIL. The
  link is not read, and the address does not change.

- [ ] **Step 7: Implement.**
  - **`MapView`** :
    - starts from `initialCamera`, or the current Boudry view, and from `initialLayer` ;
    - calls `onViewChange` on `onMoveEnd`, with the map's centre, zoom and current layer ;
    - calls it again when the layer changes, with the map's current camera.
    `MapViewName` keeps its three names.
  - **`useAddressBar`** :
    - its effect does nothing while `view` is `null` ;
    - otherwise it writes `location.pathname + mapLinkSearch(view, pinId) + location.hash` with
      `history.replaceState(history.state, "", …)`, only when that differs from the current address.
  - **`App`** :
    - reads `readMapLink(window.location.search)` once, in a `useState` initialiser. This one call to `src/lib/`
      stays in `App`, so `src/links/` only writes the address ;
    - keeps the last view reported by the map in its state ;
    - calls `useAddressBar(view, null)`. Task 5 replaces `null` with the open pin.

- [ ] **Step 8: Run the tests and see them pass.** Run the spec file, then `npm run check` and `npm run e2e`.
  Expected: PASS.

- [ ] **Step 9: Commit** « Open the map on the view a link names, and keep the address in step ».

---

### Task 3: Mode « Mesurer » : distance à plat et cap

**Files:**
- Create:
  - `src/map/measure-points.ts` and `src/map/measure-points.test.ts` ;
  - `src/map/useMeasure.ts` ;
  - `src/map/MeasureButton.tsx`, `src/map/MeasureBar.tsx`, `src/map/MeasureLine.tsx` ;
  - `src/map/measure.css` ;
  - `e2e/measure.spec.ts`.
- Modify: `src/map/MapView.tsx`, `src/map/map.css`, `src/i18n/fr.ts`, `e2e/spots.ts`
- Pre-approved split: if `MapView` passes its limits, the overlays go in a new `src/map/MapOverlays.tsx`. The
  overlays are the view switcher, the bottom-left corner and the bars.

**Interfaces:**
- Consumes (task 1) : `measureBetween`, `Measurement`, `formatDistanceM`, `formatBearingDeg`.
- Produces :
  - `type MeasurePoints = { from: Wgs84; to: Wgs84 | null }` ;
  - `addMeasurePoint(points: MeasurePoints | null, point: Wgs84): MeasurePoints` ;
  - `useMeasure(placing: boolean)`, which returns
    `{ active: boolean; points: MeasurePoints | null; measurement: Measurement | null; start(): void; finish(): void; add(point: Wgs84): void }`.
  Task 4 extends this return value.
- Texts, in `fr.ts` under `measure`, verbatim :

```ts
measure: {
  start: "Mesurer",
  label: "Mesure",
  from: "Touchez le point de départ.",
  to: "Touchez le point d'arrivée.",
  again: "Touchez la carte pour recommencer.",
  finish: "Terminer",
  flat: (distance: string) => `${distance} à plat`,
  bearing: (out: string, back: string) => `Cap magnétique ${out}, retour ${back}`,
  tooClose: "Points trop proches pour un cap.",
},
```

- [ ] **Step 1: Write the failing unit test**, in `measure-points.test.ts` :
  - the first point opens a measure, `{ from: X, to: null }` ;
  - the second point ends it, `{ from: X, to: Y }` ;
  - a third point starts a new one, `{ from: Z, to: null }`.

- [ ] **Step 2: Run it and see it fail.** Then implement `addMeasurePoint` and see it pass.

- [ ] **Step 3: Update `e2e/spots.ts`.**
  - `depthTap.phone` becomes `{ e: 2_557_100, n: 1_200_400 }`, and `depthTap.desktop` becomes
    `{ e: 2_557_300, n: 1_200_400 }`.
  - Add `MEASURE = { a: { e: 2_557_240, n: 1_201_120 }, b: { e: 2_557_300, n: 1_201_200 }, centre: { e: 2_557_270, n: 1_201_160 } }`.
    Its comment says that no pin is ever saved there, and that the tests open it at zoom 17.
  - The comment of `depthTap` stays true: every point is in deep water.

- [ ] **Step 4: Write the failing end-to-end tests**, in `e2e/measure.spec.ts`, on the three sizes, from
  `viewLink(viewAt(MEASURE.centre, 17))` :
  - **`measures the distance and the bearing between two taps`** :
    - click « Mesurer » ; the bar named « Mesure » shows « Touchez le point de départ. » ;
    - `tapInView` on `a` : « Touchez le point d'arrivée. » ;
    - `tapInView` on `b` :
      - the number before « m à plat » is between 99 and 101 ;
      - `Cap magnétique (\d+)°, retour (\d+)°` reads 33 ± 1 and 213 ± 1.
    A comment says these values hold within 1° until about 2030.
  - **`starts again on a third tap`** : after `a`, `b`, `a`, the bar shows « Touchez le point d'arrivée. ».
  - **`ends with « Terminer » or Escape`** :
    - « Terminer » hides the bar and shows « Mesurer » and the readout again ;
    - after « Mesurer » again, Escape hides the bar.
  - **`ends when a pin placement starts`** :
    - as diver `a` (`openAsDiver`), click « Mesurer » ;
    - open the panel with `openPanel` (it unfolds the drawer on the phone), then click « Ajouter une épingle » ;
    - the measure bar is hidden and the placement bar is shown.
  - **`keeps the measure controls within reach`** :
    - « Mesurer » and « Terminer » are at least 44 px tall ;
    - `expectClearAtEverySize` (`e2e/layout.ts`) passes for the measure bar.
  - **`marks both ends on the map`** : after `a` and `b`, two `.measure-point` are visible, each centred within
    4 px of where the test tapped.

- [ ] **Step 5: Run them and see them fail.** Expected: FAIL, there is no « Mesurer ».

- [ ] **Step 6: Implement.**
  - **`useMeasure`** :
    - `start` and `finish` switch the mode ;
    - `add` uses `addMeasurePoint`, and computes `measureBetween(from, to, new Date())` when a measure is complete ;
    - an effect, while active, ends the mode on Escape ;
    - a placement that starts while measuring ends the measure. Use the same "adjust state while rendering"
      pattern as `useDepthReading`.
  - **`MapView`** :
    - while measuring, a map click goes to `add`, the long press is off, and the readout and its tap marker are
      hidden. Markers keep opening their sheet until task 4 ;
    - « Mesurer » (`MeasureButton`) sits with the readout in a `.map-corner` container at the bottom left, the
      button above. It is hidden while placing or measuring.
  - **`MeasureBar`** :
    - a `section` named « Mesure » in the place of the placement bar ;
    - its prompt, or its result: `flat(formatDistanceM(flatM))`, then `bearing(…)` or `tooClose`, then `again` ;
    - « Terminer » ;
    - the result sits in an `aria-live="polite"` region.
  - **`MeasureLine`** :
    - a GeoJSON source with two line layers, a white casing 6 px wide under a `#0b2545` line 3 px wide ;
    - a `Marker` with a `.measure-point` at each end ;
    - the ids start with `measure-`.
  - **Styles** in `measure.css`, following the placement bar. Moving the readout into `.map-corner` changes
    `map.css` only where needed.

- [ ] **Step 7: Run the tests and see them pass.** Run the spec file, then `npm run check` and `npm run e2e`.

- [ ] **Step 8: Commit in two parts**, each passing `npm run check` :
  1. « Let anyone measure a distance and a bearing on the map » : state, button, bar, texts, styles, spots, and
     every end-to-end test but « marks both ends on the map » ;
  2. « Draw the measured line » : `MeasureLine`, its styles and « marks both ends on the map ».
  If the task passes 400 changed lines, each part goes in its own pull request : 5c, then 5c-2.

---

### Task 4: Le long du fond, profondeurs aux bouts, épingles comme points

**Files:**
- Modify: `src/map/useMeasure.ts`, `src/map/MeasureBar.tsx`, `src/i18n/fr.ts`, `e2e/measure.spec.ts`,
  `e2e/spots.ts`
- Create, only if `useMeasure` passes its limits: `src/map/useBottomReading.ts`

**Interfaces:**
- Consumes :
  - `samplePoints`, `alongBottomM` (task 1) ;
  - `readBoudryDepth(point: Wgs84): Promise<number | null>` (`src/map/boudry-depth.ts`) ;
  - `formatDepthM`.
- Produces : `useMeasure` also returns `bottom: BottomReading | null`, with
  `type BottomReading = { status: "reading" } | { status: "done"; alongBottomM: number | null; fromDepthM: number | null; toDepthM: number | null }`.
- Texts, added to `measure`, verbatim :

```ts
alongBottom: (distance: string) => `${distance} le long du fond`,
alongBottomReading: "Lecture des profondeurs…",
alongBottomUnknown: "Longueur le long du fond inconnue : une partie du trajet est hors des données.",
depths: (from: string, to: string) => `De ${from} à ${to} de profondeur`,
noDepth: "—",
```

- [ ] **Step 1: Add `MEASURE_PINS`** to `e2e/spots.ts` : `p: { e: 2_556_700, n: 1_199_300 }`,
  `q: { e: 2_557_000, n: 1_199_300 }`. A comment says that the line between them runs along the southern edge of
  the data, where some points have no depth.

- [ ] **Step 2: Write the failing end-to-end tests**, in `e2e/measure.spec.ts`.
  - **`measures along the bottom and gives the depths at both ends`** (three sizes) :
    - tap `a` then `b` as in task 3 ;
    - the number before « m le long du fond » is at least the number before « m à plat », and at most that
      plus 30 ;
    - the bar matches `/De \d+,\d m à \d+,\d m de profondeur/`.
  - **`measures from one pin to another with the keyboard`** (ordinateur only, `test.skip` elsewhere) :
    - diver `b` creates two pins on `p` and `q` with `testPins.create`, named `Mesure P <taille> <Date.now()>` and
      `Mesure Q …` ;
    - a visitor opens `/` and clicks « Mesurer » ;
    - focus the marker whose name starts with the P name (`.map-area`), press Enter ; same for Q ;
    - the bar shows « 300 m à plat », and `Cap magnétique (\d+)°` reads 86 ± 1 ;
    - the bar shows « Longueur le long du fond inconnue : une partie du trajet est hors des données. ».

- [ ] **Step 3: Run them and see them fail.**

- [ ] **Step 4: Implement.**
  - When `add` completes a measure:
    - read `readBoudryDepth` for every point of `samplePoints`, all at once ;
    - then set `bottom` to `done`, with `alongBottomM`, the first depth and the last depth.
    Until then, `bottom` is `{ status: "reading" }`.
  - Drop a result whose measure is no longer the current one: a counter in a ref, as in `usePlacement`.
  - In `MapView`, while measuring, an activated marker gives its own point to `add` and does not call
    `onMarkerSelect`. An open sheet stays open.
  - `MeasureBar` shows, after the flat distance, one of the three texts: `alongBottom`, `alongBottomReading` or
    `alongBottomUnknown`. Once the reading is done, it shows `depths` after the bearing, each depth written with
    `formatDepthM` or `noDepth`.

- [ ] **Step 5: Run the tests and see them pass.** Run the spec file, then `npm run check` and `npm run e2e`.

- [ ] **Step 6: Commit** « Measure along the bottom and from pin to pin ».

---

### Task 5: Lien et partage d'une épingle

**Files:**
- Create :
  - `src/pins/linked-pin.ts` and `src/pins/linked-pin.test.ts` ;
  - `src/pins/useLinkedPin.ts` ;
  - `src/pins/useShare.ts`, `src/pins/ShareButton.tsx`, `src/pins/ShareStatus.tsx` ;
  - `e2e/pin-link.spec.ts`.
- Modify :
  - `src/pins/panel-state.ts` (`Notice` gains `"missing"`) and `src/pins/PanelNotice.tsx` ;
  - `src/pins/usePinsPanel.ts`, `src/pins/PinSheet.tsx`, `src/pins/SheetActions.tsx`, `src/pins/pin-sheet.css` ;
  - `src/App.tsx`, `src/i18n/fr.ts`, `e2e/spots.ts`.

**Interfaces:**
- Consumes : `pinLink` and `readMapLink(...).pinId` (task 2) ; `selectPin` ; `PinsLoad`.
- Produces :
  - `openLinkedPin(state: PanelState, pins: readonly Pin[], pinId: string): PanelState` ;
  - `useLinkedPin(requestedPinId: string | null, load: PinsLoad, setState: Dispatch<SetStateAction<PanelState>>): string | null`,
    which returns the id still waiting ;
  - `usePinsPanel(siteId: string, requestedPinId: string | null)` ;
  - `PinsBoard.linkedPinId: string | null`, which is the waiting id, else the pin of the open sheet, else the
    existing pin of the open form ;
  - `type ShareStatus = { kind: "copied" } | { kind: "manual"; url: string } | null` ;
  - `useShare(pin: Pin): { share: () => void; status: ShareStatus }`.
- Texts, verbatim :

```ts
links: { missing: "Cette épingle n'existe pas ou a été supprimée." },
share: { button: "Partager", copied: "Lien copié.", copyThis: "Copiez ce lien :" },
```

- [ ] **Step 1: Write the failing unit tests**, in `linked-pin.test.ts` :
  - **found** : `openLinkedPin(INITIAL_PANEL, [pin], pin.id)` gives
    - `view` `{ kind: "sheet", pinId: pin.id, confirmingDelete: false }` ;
    - `open: true` ;
    - `focus.point` equal to `pin.point`.
  - **missing** : `openLinkedPin(INITIAL_PANEL, [pin], OTHER_ID)` gives `notice: "missing"`, `open: true`, and the
    list view.

- [ ] **Step 2: Run them and see them fail**, then implement `openLinkedPin` (`selectPin` when found) and see them
  pass.

- [ ] **Step 3: Add `SPOTS.link`** : phone `{ e: 2_556_600, n: 1_200_300 }`, tablet `{ e: 2_556_800, n: 1_200_300 }`,
  desktop `{ e: 2_556_800, n: 1_200_100 }`. Each is at least 200 m from every other reserved point and from the
  centre of the initial view, about (2 557 000 ; 1 200 300).

- [ ] **Step 4: Write the failing end-to-end tests**, in `e2e/pin-link.spec.ts`, on the three sizes.
  - **`opens the pin a link names, for a visitor`**, the acceptance test :
    - diver `b` creates a pin on `SPOTS.link[size]` ;
    - a visitor opens `/?pin=<id>` ;
    - the sheet's `h3` shows its name ;
    - its marker (`.map-area`, name starting with the pin name) is in the viewport.
  - **`says when a linked pin no longer exists`** :
    - open `/?pin=00000000-0000-4000-8000-000000000000` ;
    - the alert « Cette épingle n'existe pas ou a été supprimée. » is visible, the phone's drawer included.
  - **`shares the link of a pin`** :
    - on the phone and the tablet, an `addInitScript` defines `navigator.share` as a function that records what
      it receives. « Partager » hands over `{ title: <name>, url: <baseURL>/?pin=<id> }`.
    - on the computer, an `addInitScript` removes `Navigator.prototype.share`, and the context grants
      `clipboard-read` and `clipboard-write`. « Partager » shows « Lien copié. », and the clipboard holds the
      link.
    - « Partager » is at least 44 px tall.
  - **`names the open pin in the address`** :
    - after the link opens the pin, the address matches `/\?lat=.+&pin=<id>$/`. The map has moved to the pin, so
      the address was rewritten ;
    - after the sheet's back button (`fr.pins.backToList`), the address no longer contains `pin=`.

- [ ] **Step 5: Run them and see them fail.**

- [ ] **Step 6: Implement.**
  - **`useLinkedPin`** :
    - keeps the request in its own state ;
    - while rendering, once `load.status === "loaded"`, it clears the request and applies
      `setState((state) => openLinkedPin(state, load.pins, id))`. Use the pattern of `useDepthReading`.
    - a failed load keeps the request for the next successful one.
  - **`usePinsPanel`** :
    - takes `requestedPinId` and exposes `linkedPinId` ;
    - pre-approved: if it passes 50 lines, move the `panel` props into a helper in the same folder.
  - **`App`** : passes `link.pinId`, and calls `useAddressBar(view, board.linkedPinId)`.
  - **Panel notice** : `PanelNotice` maps `missing` to `fr.links.missing`.
  - **Sharing** :
    - `useShare` builds `pinLink(window.location.origin, pin.id)` ;
    - if `"share" in navigator`, it calls `navigator.share({ title: pin.name, url })`. An `AbortError` does
      nothing, and any other error falls back to copying ;
    - otherwise it copies with `navigator.clipboard.writeText`. On success the status is `copied`, on failure
      `manual` ;
    - the status belongs to the pin it was made for, and is `null` for any other pin.
  - **Placement of « Partager »** :
    - `ShareButton` is an outlined button `.pin-share`, first in `.pin-actions` ;
    - `SheetActions` takes it as `children` and hides it with the rest while the question is asked ;
    - for a visitor, `PinSheet` shows a `.pin-actions` row with `ShareButton` only ;
    - `ShareStatus` sits under the row: a `role="status"` paragraph « Lien copié. », or `copyThis` with the link in
      a read-only field, selected when it appears.
  - **Styles** : `.pin-share` joins the outlined-button selector lists of `pin-sheet.css`.

- [ ] **Step 7: Run the tests and see them pass.** Run the spec file, then `npm run check` and `npm run e2e`.

- [ ] **Step 8: Commit in two parts**, each passing `npm run check` :
  1. « Open the pin a link names » : `openLinkedPin`, `useLinkedPin`, the notice, the address, and the tests
     « opens the pin… », « says when… » and « names the open pin… » ;
  2. « Let anyone share a pin » : « Partager », its status and « shares the link of a pin ».
  If the task passes 400 changed lines, each part goes in its own pull request : 5e, then 5e-2.

---

### Task 6: Ma position

**Files:**
- Create: `src/map/LocateControl.tsx`, `src/map/locate.css`, `e2e/locate.spec.ts`
- Modify: `src/map/MapView.tsx`, `src/i18n/fr.ts`

**Interfaces:**
- Produces : `LocateControl()`, rendered in `MapView` right after `NavigationControl`. MapLibre puts the later
  control above, so the position button sits above the zoom.
- Texts, verbatim :
  - under `mapLibre` : `"GeolocateControl.FindMyLocation": "Afficher ma position"` and
    `"GeolocateControl.LocationNotAvailable": "Position indisponible"` ;
  - a new section :

```ts
locate: {
  unavailable:
    "Position indisponible. Autorisez la localisation pour ce site dans les réglages du navigateur.",
  dismiss: "OK",
},
```

- [ ] **Step 1: Write the failing end-to-end tests**, in `e2e/locate.spec.ts`, on the three sizes.
  - **`shows where the diver is`** :
    - the context grants `geolocation` and sets the position to `lv95ToWgs84(SPOTS.depthTap[size])` ;
    - click « Afficher ma position » ;
    - `.maplibregl-user-location-dot` becomes visible. Once the map has moved, the dot's centre is within 10 px of
      the centre of the map area : the map went to the given position.
  - **`explains when the position is refused`** :
    - no permission is granted ;
    - after the click, the alert shows `fr.locate.unavailable` ;
    - « OK » is at least 44 px tall, and hides the alert.

- [ ] **Step 2: Run them and see them fail.**

- [ ] **Step 3: Implement `LocateControl`.**
  - It renders `GeolocateControl` with:
    - `position="bottom-right"` ;
    - `trackUserLocation` ;
    - `positionOptions={{ enableHighAccuracy: true }}` ;
    - `onError` that shows the message ;
    - `onGeolocate` that hides it.
  - The message is a `role="alert"` box at the top of the map, where the bars sit, with « OK ».
  - Styles go in `locate.css`.
  - The position is never stored nor sent: no code reads it besides the control.
  - Known limit, written in the pull request and not coded: when the browser already refuses the position as the
    page loads, MapLibre greys the button and labels it « Position indisponible », without any event, so the
    message cannot show.

- [ ] **Step 4: Run the tests and see them pass.** Run the spec file, then `npm run check` and `npm run e2e`.

- [ ] **Step 5: Commit** « Show the diver's position on the map ».

---

## Réception de l'étape

- `e2e/pin-link.spec.ts`, « opens the pin a link names, for a visitor », passe sur les trois tailles.
- `e2e/measure.spec.ts` passe sur les trois tailles, avec 100 m à ±1 m. Le test au clavier donne 300 m.
- Le contrôleur mesure à la main les deux points de `MEASURE` sur map.geo.admin.ch, si un navigateur est
  disponible, et note le résultat dans la demande 5c.
