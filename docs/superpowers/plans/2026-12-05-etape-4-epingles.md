# Étape 4, épingles : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Les plongeurs posent, modifient, déplacent, suppriment et remettent en ligne des épingles ; tout le
monde les voit sur la carte et dans un panneau, les filtre par type et les exporte, sur téléphone, tablette et
ordinateur.

**Architecture:** `src/App.tsx` assemble la carte (`src/map/` : marqueurs génériques et mode pose), le bouton de
compte (`src/auth/`) et le panneau des épingles (`src/pins/`), qui lit et écrit par
`src/data/pins-repository.ts`. La navigation du panneau, les brouillons, l'export et les conversions sont des
fonctions pures testées par Vitest ; le reste est vérifié par Playwright sur trois tailles, contre la base
locale, avec des sessions de plongeur préparées avant les tests.

**Tech Stack:** React 19, react-map-gl 8 (MapLibre), `@supabase/supabase-js` 2.119, Vitest 5, Playwright 1.65
(Chromium). Aucune dépendance nouvelle.

**Spec:** `docs/superpowers/specs/2026-12-05-etape-4-epingles-design.md`

## Global Constraints

- Code, identifiants, commentaires et messages de commit en anglais. Textes de l'interface en français, en
  vouvoyant, seulement dans `src/i18n/fr.ts`. Documentation et descriptions de demande de fusion en français.
- Dans `src/` : 200 lignes par fichier, 50 par fonction, complexité 10, imbrication 3, 4 paramètres (ESLint).
  Pas de `any`, pas de `as` (`as const` et `satisfies` permis), aucune règle ni test désactivé. Un composant par
  fichier. Un `useEffect` ne sert qu'à se synchroniser avec l'extérieur (carte, Supabase, focus), jamais à
  calculer une valeur.
- `@supabase/supabase-js` seulement dans `src/data/` ; MapLibre, react-map-gl et pmtiles seulement dans
  `src/map/`. `src/pins/` n'importe ni `src/map/` ni `src/auth/` ; `src/map/` n'importe ni `src/pins/` ni
  `src/data/`. `src/App.tsx` assemble. Un type échangé entre la carte et les épingles est écrit des deux côtés,
  de même forme : TypeScript compare les formes.
- Aucune dépendance nouvelle, aucune migration, aucun fichier modifié dans `supabase/`.
- Mise en page : ordinateur à partir de 1024 px, panneau de 360 px ; tablette de 600 à 1023 px, bande de 48 px,
  360 px ouvert ; téléphone sous 600 px, barre de 56 px, 60 % de la hauteur ouvert. Requêtes de conteneur sur la
  zone de carte, nommée `map` : 600 px (sélecteur de vue), 728 px (bouton de compte, bandeau de pose). Cibles
  tactiles de 44 px au moins.
- Marqueurs : pastille de 20 px à bord blanc, cible de 44 px. Couleurs : épave `#b5651d`, structure `#5f6b7a`,
  relief `#8d6e63`, faune et flore `#2e7d32`, repère `#7b1fa2`, danger `#d32f2f`, autre `#0b2545`.
- Saisie : nom de 1 à 80 caractères, sans espace au début ni à la fin ; note de 2 000 caractères au plus ;
  profondeur de 0,1 à 999,9 au dixième ; source présente si et seulement si la profondeur l'est. Appui long :
  500 ms, 10 px, un seul doigt.
- Écritures : `23514` donne refusée, `PT429` limitée, HTTP 401 ou `42501` déconnectée ; aucune ligne écrite donne
  conflit ; toute autre erreur, réseau compris, échec. Modifier, supprimer et remettre en ligne filtrent sur
  `updated_at` tel que l'API l'a renvoyé.
- Identifiant du site en base : `boudry` (`BOUDRY.id`).
- Tests de bout en bout : pile locale lancée (`supabase start`) et `.env.local` présent. Plongeur `a` pour les
  gestes à l'écran, `b` pour les épingles préparées par l'API et le second compte. Chaque test supprime les
  épingles qu'il a créées, même en échec. Points de carte pris dans `e2e/spots.ts`. Un nom d'épingle apparaît sur
  la carte et dans la liste : chercher les marqueurs dans `.map-area`, la liste dans `.pins-panel`.
- Fin de chaque tâche : `npm run check`, puis `npm run e2e` complet. Un test qui échoue se corrige ou se discute ;
  il ne se désactive pas.
- Chaque demande de fusion reste sous 400 lignes modifiées. Commits terminés par
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` ; descriptions de demande de fusion terminées par
  `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.

## Review Focus

1. Nom ou note avec `;`, `"`, un retour à la ligne, ou qui commence par `=` : export lisible, sans formule.
   Tests à la tâche 7.
2. Un autre plongeur modifie ou supprime l'épingle pendant la saisie : conflit annoncé, saisie gardée. Tests à la
   tâche 11.
3. En mode pose, un toucher sur un marqueur existant pose l'épingle au lieu d'ouvrir l'autre fiche. Test à la
   tâche 8.
4. Téléphone, panneau ouvert : mention swisstopo et bouton de zoom visibles. Test à la tâche 2.
5. Épingle sans profondeur, sans note ou sans auteur (compte supprimé) : fiche sans trou ni « par ». Tests à la
   tâche 5.

## Demandes de fusion

| Demande | Branche, empilée sur la précédente | Tâches |
| --- | --- | --- |
| Conception et plan | `step-4-design`, depuis `main` | 0 |
| 4a, compte et mise en page | `step-4a-layout` | 1, 2 |
| 4b, lecture | `step-4b-reading` | 3 |
| 4c, marqueurs | `step-4c-markers` | 4 |
| 4d, liste et fiche | `step-4d-sheet` | 5 |
| 4e, filtres | `step-4e-filters` | 6 |
| 4f, export | `step-4f-export` | 7 |
| 4g, mode pose | `step-4g-placement` | 8 |
| 4h, création | `step-4h-create` | 9 |
| 4i, modification | `step-4i-edit` | 10 |
| 4j, conflits | `step-4j-conflicts` | 11 |
| 4k, suppression et réception | `step-4k-deletion` | 12 |

Aucune ne touche `supabase/` : fusion par le contrôleur quand la CI et la relecture finale sont vertes (mandat).
À la fin, captures du panneau, de la fiche et du formulaire sur les trois tailles pour le propriétaire.

---

### Task 0: Conception et plan

Commit de la conception et de ce plan sur `step-4-design`. Fait par le contrôleur.

---

### Task 1: Finitions du compte

**Files:**

- Modify: `src/auth/useAccount.ts`, `src/auth/AccountButton.tsx`, `src/auth/AccountForm.tsx`,
  `src/auth/auth.css`
- Test: `e2e/account.spec.ts`, `e2e/sign-in.spec.ts`

**Interfaces:**

- Produces: `useAccount(): { account: Account | null | undefined; displayName: string | null; setDisplayName:
(displayName: string) => void }`, `undefined` tant que la session n'est pas lue.

- [ ] **Step 1: Écrire les tests**

`e2e/account.spec.ts` :

- `never shows « Se connecter » to a signed-in diver while the page loads` : après `signIn`,
  `page.addInitScript` installe sur `document` un `MutationObserver` (sous-arbre et texte) qui pose
  `data-saw-sign-in="true"` sur `<html>` dès qu'un bouton porte le texte « Se connecter » ; `page.reload()` ; le
  bouton de compte affiche `/^Plongeur [0-9a-f]{8}$/` ; `<html>` n'a pas l'attribut `data-saw-sign-in`.
- Dans `refuses a pseudonym already taken, whatever the case` : le bas de la boîte de « Ce pseudonyme est déjà
  pris. » est au-dessus du haut du bouton « Enregistrer ».

`e2e/sign-in.spec.ts` :

- `keeps the sign-in window 16 px from the edges of a phone screen` : fenêtre de 360 × 800, « Se connecter » ;
  la boîte du dialogue vérifie `x >= 16` et `x + width <= 344`.

- [ ] **Step 2: Constater l'échec**

Run: `npm run e2e -- e2e/account.spec.ts e2e/sign-in.spec.ts`. Expected: FAIL sur les trois vérifications
nouvelles.

- [ ] **Step 3: Corriger**

- `useAccount` part de `undefined` ; `AccountButton` ne rend aucun bouton tant que `account === undefined`, ses
  fenêtres restent montées (un lien expiré ouvre toujours la connexion).
- `AccountForm` : le message `#account-message` passe entre l'aide et « Enregistrer ».
- `auth.css` : `.sign-in-dialog { box-sizing: border-box; }`, pour que la largeur maximale existante compte la
  marge intérieure.

- [ ] **Step 4: Vérifier et commiter**

Run: `npm run check`, puis `npm run e2e`. Expected: PASS. Commit : `Hide the account button until the session is
read and fix the account window spacing`.

---

### Task 2: Mise en page du panneau

**Files:**

- Create: `src/App.tsx`, `src/pins/PinsPanel.tsx`, `src/pins/pins.css`, `e2e/panel.ts`, `e2e/panel.spec.ts`
- Modify: `src/main.tsx`, `src/app.css`, `src/map/map.css`, `src/auth/auth.css`, `src/i18n/fr.ts`,
  `e2e/pointer.ts`, `e2e/layout.ts`, `e2e/depth.spec.ts`

**Interfaces:**

- Produces: `App({ linkExpired }: { linkExpired: boolean })` ; `src/main.tsx` rend
  `<App linkExpired={linkExpired} />` dans `StrictMode`.
- Produces: `PinsPanel({ count, open, onToggle, children }: { count: number; open: boolean; onToggle: () => void;
children?: ReactNode })`.
- Produces: la structure de page, dont les tests se servent :

```
div.app
  div.map-area                      MapView, AccountButton ; conteneur de requêtes « map »
  aside.pins-panel[data-open]       aria-label « Épingles »
    button.pins-toggle              « Épingles (n) », aria-expanded, aria-controls="pins-content"
    div#pins-content.pins-content   h2 « Épingles », puis le contenu
```

- Produces: dans `e2e/pointer.ts`, `type Box = { x: number; y: number; width: number; height: number }`,
  `mapBox(page: Page): Promise<Box>` (boîte de `.map-area`) et `screenPosition(point: Lv95, map: Box): { x:
number; y: number }`, qui part du centre de la zone de carte ; `pointAt` s'en sert.
- Produces: `openPanel(page: Page): Promise<void>` dans `e2e/panel.ts` : clique `.pins-toggle` s'il est visible et
  replié.
- Produces: `fr.pins.title` « Épingles », `fr.pins.toggle(count: number)` « Épingles (12) ».

- [ ] **Step 1: Écrire les tests**

`e2e/panel.spec.ts`, gabarit choisi selon la largeur de la fenêtre du projet :

- `places the pins panel for the screen size` :
  - ordinateur : panneau à droite, 360 de large, toute la hauteur ; `.pins-toggle` invisible ; titre
    « Épingles » visible ; `.map-area` large de la fenêtre moins 360 ;
  - tablette : panneau de 48 de large, bouton `aria-expanded="false"` d'au moins 44 × 44 ; clic : 360 de large,
    `aria-expanded="true"`, titre visible ; second clic : 48 ;
  - téléphone : panneau de 56 de haut collé en bas ; clic : hauteur `Math.round(0.6 * hauteur de fenêtre)` à
    1 px près, titre visible, `.map-area` au-dessus occupe le reste.
- `keeps the swisstopo source and the zoom visible beside the open panel` : `openPanel`, puis le texte de
  `fr.attribution` et le bouton de zoom avant de MapLibre sont visibles, leurs boîtes dans celle de `.map-area`.

- [ ] **Step 2: Constater l'échec**

Run: `npm run e2e -- e2e/panel.spec.ts`. Expected: FAIL, pas de panneau.

- [ ] **Step 3: Construire la page**

- `app.css` : `.app` en flex sur toute la hauteur, en colonne sous 600 px ; `.map-area` en
  `position: relative; flex: 1; min-width: 0; min-height: 0; container: map / inline-size`.
- `pins.css` : tailles des trois gabarits ; texte vertical du bouton replié sur tablette
  (`writing-mode: vertical-rl`) ; bouton caché à partir de 1024 px ; contenu caché par
  `data-open="false"` sous 1024 px ; défilement interne du contenu.
- `map.css` : la requête `max-width: 599px` du sélecteur de vue devient `@container map (max-width: 599px)`. La
  règle des boutons MapLibre pour pointeur grossier reste une requête média.
- `auth.css` : `max-width: 727px` devient `@container map (max-width: 727px)`, commentaire ramené à la largeur
  de la carte.
- `App` : état `open` local (il passe dans l'état du panneau à la tâche 5), `count={0}` jusqu'à la tâche 3.
- `e2e/depth.spec.ts` : l'appel à `screenPosition` reçoit `await mapBox(page)`.
- `e2e/layout.ts` : la carte passe sous 728 px à 1087 px de fenêtre sur ordinateur (1088 − 360) et à 775 px sur
  tablette (776 − 48) ; `expectClearAtEverySize` vérifie les largeurs `[largeur du projet, 1088, 1087, 776, 775,
360]`.

- [ ] **Step 4: Vérifier et commiter**

Run: `npm run check`, puis `npm run e2e`. Expected: PASS, tests des étapes 2 et 3 compris. Commit : `Add the pins
panel beside the map for phone, tablet and desktop`.

---

### Task 3: Lecture des épingles

**Files:**

- Create: `src/lib/ewkb.ts`, `src/lib/ewkb.test.ts`, `src/data/pin-row.ts`, `src/data/pin-row.test.ts`,
  `src/data/pins-repository.ts`, `src/pins/usePins.ts`
- Modify: `src/map/site.ts`, `src/App.tsx`, `e2e/map.spec.ts`

**Interfaces:**

- Produces: `pointFromEwkb(hex: string): Wgs84 | null` et `ewktPoint(point: Wgs84): string` dans
  `src/lib/ewkb.ts`.
- Produces: dans `src/data/pin-row.ts`, module sans client Supabase :

```ts
export type PinType = Database["public"]["Enums"]["pin_type"];
export type DepthSource = Database["public"]["Enums"]["depth_source"];
export type Pin = {
  id: string;
  name: string;
  type: PinType;
  point: Wgs84;
  depthM: number | null;
  depthSource: DepthSource | null;
  note: string;
  updatedAt: string; // exactly as the API returned it
  authorName: string | null;
};
export const PIN_SELECT =
  "id, name, type, geom, depth_m, depth_source, note, updated_at, author:profiles!pins_updated_by_fkey(display_name)";
export function pinFromRow(row: PinRow): Pin | null;
```

`PinRow` est la forme rendue par `PIN_SELECT` (`geom: unknown`, `author: { display_name: string } | null`).

- Produces: `listPins(siteId: string): Promise<Pin[] | null>` dans `src/data/pins-repository.ts` : épingles non
  supprimées du site, `null` en cas d'erreur, lignes illisibles écartées.
- Produces: `usePins(siteId: string): { load: PinsLoad; reload: () => void }` dans `src/pins/usePins.ts`, avec
  `type PinsLoad = { status: "loading" } | { status: "failed" } | { status: "loaded"; pins: Pin[] }`. Premier
  chargement `loading` ; un rechargement garde l'état affiché jusqu'à la réponse.
- Produces: `BOUDRY.id = "boudry"` dans `src/map/site.ts`.

- [ ] **Step 1: Écrire les tests**

`src/lib/ewkb.test.ts` :

- `reads the point of an EWKB answer` :
  `pointFromEwkb("0101000020E6100000522AE109BD7E1B402A8D98D9E7794740")` donne `lat` et `lon` proches de
  46.952388 et 6.873768 (`toBeCloseTo(…, 6)`).
- `refuses what is not a WGS84 point` : `null` pour `""`, `"zz"`, le même point sans SRID
  (`"0101000000522AE109BD7E1B402A8D98D9E7794740"`), avec le SRID 2056
  (`"010100002008080000522AE109BD7E1B402A8D98D9E7794740"`), et une ligne
  (`"0102000020E610000002000000" + "00".repeat(32)`).
- `writes a point as EWKT, longitude first` : `ewktPoint({ lat: 46.952388, lon: 6.873768 })` vaut
  `"SRID=4326;POINT(6.873768 46.952388)"`.

`src/data/pin-row.test.ts` :

- `turns a row into a pin` : la ligne `{ id: "p1", name: "Épave du Lac", type: "wreck", geom: <EWKB ci-dessus>,
depth_m: 12.5, depth_source: "measured", note: "Bouée jaune", updated_at: "2026-12-05T06:37:41.209274+00:00",
author: { display_name: "Marin" } }` donne l'épingle de mêmes valeurs, `updatedAt` identique au texte,
  `authorName: "Marin"`.
- `leaves the author empty when the account is gone` : `author: null` donne `authorName: null`.
- `drops a row whose position cannot be read` : `geom: 42` et `geom: "zz"` donnent `null`.

`e2e/map.spec.ts` : `contacts no other service than swisstopo` devient `contacts no other service than swisstopo
and the pins database` ; l'hôte de `supabaseEnv().url` rejoint `ALLOWED_HOSTS`, et le test vérifie qu'il a bien
été contacté.

- [ ] **Step 2: Constater l'échec**

Run: `npm run test` puis `npm run e2e -- e2e/map.spec.ts`. Expected: FAIL (modules absents ; aucune requête à
la base).

- [ ] **Step 3: Implémenter**

- EWKB : petit-boutiste seulement (premier octet `01`), mot de type `0x20000001`, SRID 4326, puis x = longitude
  et y = latitude en `float64` ; le reste donne `null`.
- `listPins` : `.from("pins").select(PIN_SELECT).eq("site_id", siteId).is("deleted_at", null)`.
- `App` : `usePins(BOUDRY.id)` ; `count` vaut le nombre d'épingles chargées, 0 sinon.

- [ ] **Step 4: Vérifier et commiter**

Run: `npm run check`, puis `npm run e2e`. Expected: PASS. Commit : `Read the pins of the site at page load`.

---

### Task 4: Marqueurs et sessions de test

**Files:**

- Create: `src/pins/pin-types.ts`, `src/pins/markers.ts`, `src/pins/markers.test.ts`, `src/map/MapMarkers.tsx`,
  `e2e/divers.setup.ts`, `e2e/session.ts`, `e2e/divers.ts`, `e2e/pins-api.ts`, `e2e/spots.ts`,
  `e2e/markers.spec.ts`
- Modify: `src/map/MapView.tsx`, `src/map/map.css`, `src/i18n/fr.ts`, `src/App.tsx`, `playwright.config.ts`,
  `.gitignore`, `e2e/account.spec.ts`, `README.md`

**Interfaces:**

- Produces: dans `src/pins/pin-types.ts`, `PIN_TYPES: readonly PinType[]` = `["wreck", "structure", "relief",
"fauna_flora", "landmark", "hazard", "other"]` (ordre d'affichage), `PIN_COLORS: Record<PinType, string>`
  (couleurs des contraintes globales), `PIN_TYPE_LABELS: Record<PinType, string>` = `fr.pinTypes`.
- Produces: `fr.pinTypes` = « Épave », « Structure », « Relief », « Faune et flore », « Repère », « Danger »,
  « Autre », dans cet ordre de clés.
- Produces: dans `src/pins/markers.ts`, `type MarkerSpec = { id: string; point: Wgs84; color: string; name:
string; label: string; selected: boolean }` et `pinMarkers(pins: readonly Pin[], selectedId: string | null):
MarkerSpec[]`, avec `label` = `"{nom}, {type}"`.
- Produces: dans `src/map/MapMarkers.tsx`, `type MapMarker` de même forme et `MapMarkers({ markers, onSelect })`.
- Produces: `MapView({ markers, onMarkerSelect }: { markers: readonly MapMarker[]; onMarkerSelect: (id: string)
=> void })`.
- Produces (tests de bout en bout) :
  - `e2e/session.ts` : `signIn(page: Page, email: string): Promise<void>`, déplacé tel quel d'`account.spec.ts`.
  - `e2e/divers.ts` : `type Size = "phone" | "tablet" | "desktop"`, `type Role = "a" | "b"`,
    `sizeOf(testInfo: TestInfo): Size`, `diverStateFile(size: Size, role: Role): string`
    (`e2e/.auth/<taille>-<rôle>.json`), `openAsDiver(browser: Browser, testInfo: TestInfo, role: Role):
Promise<{ page: Page; token: string; close: () => Promise<void> }>` (contexte avec `baseURL`, fenêtre,
    `isMobile` et `hasTouch` du projet, et la session du plongeur).
  - `e2e/pins-api.ts` : `type TestPin = { name: string; type: PinType; at: Lv95; depthM?: number; depthSource?:
DepthSource; note?: string }`, `createPinAs(request: APIRequestContext, token: string, pin: TestPin):
Promise<string>` (identifiant) et `removePinAs(request: APIRequestContext, token: string, id: string):
Promise<void>` (suppression douce, sans effet sur une épingle déjà supprimée).
  - `e2e/spots.ts` : `STACK` et `SPOTS`, ci-dessous.

- [ ] **Step 1: Écrire le test unitaire**

`src/pins/markers.test.ts` :

- `describes a pin for the map` : une épave « Épave du Lac » donne `{ id, point, color: "#b5651d", name:
"Épave du Lac", label: "Épave du Lac, Épave", selected: false }`.
- `marks the chosen pin` : avec son identifiant, `selected: true` ; les autres restent `false`.

- [ ] **Step 2: Préparer les sessions**

- `playwright.config.ts` : projets `setup-phone`, `setup-tablet` et `setup-desktop`
  (`testMatch: /divers\.setup\.ts/`) ; `phone`, `tablet` et `desktop` dépendent chacun du sien.
- `e2e/divers.setup.ts` : pour la taille du projet, plongeurs `a` et `b`. Si leur fichier de session a moins de
  15 minutes, il resert ; sinon `signIn` avec `diver-<rôle>-<taille>-<horodatage>@example.test`, puis
  `context.storageState({ path })`.
- `.gitignore` : `e2e/.auth/`, sessions des comptes locaux de test.
- Jeton : dans le fichier de session, l'entrée de `localStorage` dont le nom finit par `-auth-token`, champ
  `access_token`, lue sans `as`.
- `createPinAs` : `POST /rest/v1/pins` avec `apikey`, `Authorization: Bearer <jeton>` et
  `Prefer: return=representation` ; `site_id: "boudry"`, position `ewktPoint(lv95ToWgs84(at))`.
- `e2e/spots.ts` :

```ts
// Where tests put or touch pins. Tests share one database and run at the same time, so points stay 200 m
// (about 60 px at the initial zoom) from one another and from the points of depth.spec.ts, inside the part
// of a phone screen that no control covers. Tests that reach their pins through the list put them on STACK.
export const STACK: Lv95 = { e: 2_557_400, n: 1_200_900 };
export const SPOTS = {
  marker: {
    phone: { e: 2_556_600, n: 1_200_900 },
    tablet: { e: 2_556_800, n: 1_200_900 },
    desktop: { e: 2_557_000, n: 1_200_900 },
  },
} satisfies Record<string, Record<Size, Lv95>>;
```

- `README.md` : les tests de bout en bout connectent deux plongeurs par taille d'écran, sessions gardées dans
  `e2e/.auth/` et renouvelées après 15 minutes.
- `e2e/account.spec.ts` importe `signIn` d'`e2e/session.ts`.

- [ ] **Step 3: Écrire les tests de bout en bout**

`e2e/markers.spec.ts`, épingles préparées par `b`, vues par un visiteur :

- `shows each pin where it was placed` : épave `Marqueur <taille> <horodatage>` à `SPOTS.marker[taille]` ; dans
  `.map-area`, le bouton `Marqueur …, Épave` est visible, le centre de sa boîte à 3 px au plus de
  `screenPosition(point, await mapBox(page))`.
- `hides deleted pins` : deux épingles sur `STACK`, la seconde supprimée par l'API ; une fois le marqueur de la
  première visible, aucun bouton au nom de la seconde.
- `selects a pin without reading the depth there` : clic sur le marqueur ; il passe à `data-selected="true"` et
  montre son nom ; aucun `.tap-marker`.

- [ ] **Step 4: Constater l'échec**

Run: `npm run test` puis `npm run e2e -- e2e/markers.spec.ts`. Expected: FAIL, ni module ni marqueur.

- [ ] **Step 5: Afficher les marqueurs**

- `MapMarkers` : un `<Marker anchor="center">` par marqueur, contenant
  `<button type="button" className="pin-marker" aria-label={label} data-selected={selected}>`, la pastille
  (couleur en `background`) et, si choisi, le nom. Le `onClick` du `Marker` appelle
  `event.originalEvent.stopPropagation()` avant `onSelect(id)` : le clic n'atteint pas la lecture de profondeur.
- `map.css` : pastille de 20 px, bord blanc de 2 px, cible de 44 × 44, pastille de 28 px quand choisie,
  étiquette du nom à côté.
- `App` : `selectedId` local (il passe dans l'état du panneau à la tâche 5), `pinMarkers(pins, selectedId)`.

- [ ] **Step 6: Vérifier et commiter**

Run: `npm run check`, puis `npm run e2e`. Expected: PASS. Commits : `Prepare diver sessions for end-to-end tests`,
puis `Show the pins on the map`.

---

### Task 5: Liste et fiche

**Files:**

- Create: `src/pins/panel-state.ts`, `src/pins/panel-state.test.ts`, `src/pins/visible-pins.ts`,
  `src/pins/visible-pins.test.ts`, `src/pins/PinList.tsx`, `src/pins/PinSheet.tsx`, `src/pins/usePinsPanel.ts`,
  `src/i18n/fr.test.ts`, `e2e/sheet.spec.ts`
- Modify: `src/lib/format.ts`, `src/lib/format.test.ts`, `src/pins/PinsPanel.tsx`, `src/pins/pins.css`,
  `src/map/MapView.tsx`, `src/App.tsx`, `src/i18n/fr.ts`, `e2e/pins-api.ts`, `e2e/spots.ts`

**Interfaces:**

- Produces: `formatDay(instant: string): string` dans `src/lib/format.ts`, par
  `Intl.DateTimeFormat("fr-CH", { timeZone: "Europe/Zurich", day: "numeric", month: "long", year: "numeric" })`.
- Produces: `sortedByName(pins: readonly Pin[]): Pin[]` dans `src/pins/visible-pins.ts`, par
  `Intl.Collator("fr", { sensitivity: "base", numeric: true })`.
- Produces: dans `src/pins/panel-state.ts` :

```ts
export type FocusRequest = { point: Wgs84; key: number };
export type PanelView = { kind: "list" } | { kind: "sheet"; pinId: string };
export type PanelState = {
  view: PanelView;
  open: boolean;
  focus: FocusRequest | null;
  lastPinId: string | null;
};
export const INITIAL_PANEL: PanelState; // list, closed, no focus, no last pin
export function togglePanel(state: PanelState): PanelState;
export function selectPin(state: PanelState, pin: Pin): PanelState;
export function showList(state: PanelState): PanelState;
export function shownPin(state: PanelState, pins: readonly Pin[]): Pin | null;
```

- Produces: `usePinsPanel(siteId: string): PinsBoard` dans `src/pins/usePinsPanel.ts`, seul hook qu'appelle
  `App`. `PinsBoard` porte au moins `markers: MarkerSpec[]`, `focus: FocusRequest | null`,
  `selectMarker(id: string): void` et `panel`, les propriétés de `PinsPanel`. Les tâches suivantes l'étendent ;
  le hook reste un assemblage de hooks plus petits pour tenir dans les limites de taille.
- Produces: `MapView` reçoit `focus: FocusRequest | null` : à chaque nouvelle demande, `easeTo` vers le point,
  zoom inchangé.
- Produces: `pseudonymOf(request: APIRequestContext, token: string): Promise<string>` dans `e2e/pins-api.ts`
  (profil dont l'identifiant est le `sub` du jeton).
- Produces: `SPOTS.sheet` = phone `{ e: 2_556_600, n: 1_200_700 }`, tablet `{ e: 2_556_800, n: 1_200_700 }`,
  desktop `{ e: 2_557_000, n: 1_200_700 }`.
- Produces: textes `fr.pins` : `loading` « Chargement des épingles… », `empty` « Aucune épingle pour
  l'instant. », `loadFailed` « Les épingles n'ont pas pu être chargées. », `retry` « Réessayer », `backToList`
  « Toutes les épingles », `noDepth` « Profondeur non renseignée », `position` « Position (LV95) »,
  `depth(depth: string, source: string)` « 12,5 m (mesurée en plongée) », `modified(day: string, author: string |
null)` « Modifiée le 5 décembre 2026 par Marin » ou « Modifiée le 5 décembre 2026 » ; `fr.depthSources` :
  `model` « lue sur la carte », `measured` « mesurée en plongée ».

- [ ] **Step 1: Écrire les tests unitaires**

- `src/lib/format.test.ts`, `formatDay` : `"2026-12-05T06:37:41.209274+00:00"` donne « 5 décembre 2026 » ;
  `"2026-12-05T23:30:00+00:00"` donne « 6 décembre 2026 » ; `"2026-07-14T22:30:00+00:00"` donne « 15 juillet
  2026 ».
- `src/pins/visible-pins.test.ts` : `sortedByName` range « Zèbre », « épave », « Bouée 10 », « Écluse »,
  « Bouée 2 », « Arbre » en « Arbre », « Bouée 2 », « Bouée 10 », « Écluse », « épave », « Zèbre ».
- `src/pins/panel-state.test.ts` :
  - `selectPin` ouvre la fiche et le panneau, demande le centrage sur le point de l'épingle avec `key` 1, puis 2
    au choix suivant, et retient `lastPinId` ;
  - `showList` revient à la liste et garde `lastPinId` ;
  - `togglePanel` inverse `open` ;
  - `shownPin` rend l'épingle de la fiche, `null` si elle n'est plus chargée ou si la vue est la liste.
- `src/i18n/fr.test.ts` : `fr.pins.modified("5 décembre 2026", null)` vaut « Modifiée le 5 décembre 2026 » ;
  avec « Marin », « Modifiée le 5 décembre 2026 par Marin ».

- [ ] **Step 2: Écrire les tests de bout en bout**

`e2e/sheet.spec.ts`, épingles préparées par `b`, vues par un visiteur :

- `opens a pin from the list and comes back` : épave `Fiche <taille> <horodatage>` sur `STACK`, 12,5 m
  `measured`, note `"Ligne 1\nLigne 2"` ; `openPanel` ; clic sur son élément dans `.pins-panel` ; le titre de
  niveau 3 vaut le nom et a le focus ; textes « Épave », « 12,5 m (mesurée en plongée) », « Position (LV95) » et
  `formatLv95(wgs84ToLv95(lv95ToWgs84(STACK)))`, la note sur deux lignes, `Modifiée le ${formatDay(maintenant)}
par ${pseudonyme de b}` ; « Toutes les épingles » ramène la liste, l'élément de l'épingle a le focus.
- `opens the sheet from the map and centres the map on the pin` : épingle à `SPOTS.sheet[taille]` ; clic sur son
  marqueur ; titre visible (le panneau s'ouvre sur tablette et téléphone) ; le centre du marqueur rejoint celui
  de `.map-area` à 2 px près (`expect.poll`).
- `shows a pin without depth or note` : « Profondeur non renseignée », aucun bloc de note.

- [ ] **Step 3: Constater l'échec**

Run: `npm run test` puis `npm run e2e -- e2e/sheet.spec.ts`. Expected: FAIL.

- [ ] **Step 4: Construire la liste et la fiche**

- `PinsPanel` : selon le chargement, « Chargement des épingles… », l'échec avec « Réessayer », « Aucune épingle
  pour l'instant. », ou la liste ; la fiche quand `shownPin` rend une épingle.
- `PinList` : `<ul>` de boutons (nom, type, profondeur par `formatDepthM`) ; au retour à la liste, le focus va à
  l'élément de `lastPinId`.
- `PinSheet` : « Toutes les épingles », `<h3 tabIndex={-1}>` qui prend le focus à l'ouverture, type avec sa
  pastille, profondeur, position `formatLv95(wgs84ToLv95(point))`, note en `white-space: pre-wrap` (absente si
  vide), ligne de modification.
- `usePinsPanel` : `usePins`, état du panneau (`useState(INITIAL_PANEL)` et transitions pures), marqueurs avec
  l'épingle de la fiche comme choisie, `selectMarker` qui appelle `selectPin`.
- `MapView` : un `useEffect` sur `focus` appelle `easeTo` par la référence de la carte.

- [ ] **Step 5: Vérifier et commiter**

Run: `npm run check`, puis `npm run e2e`. Expected: PASS. Commit : `List the pins and open their sheet`.

---

### Task 6: Filtres

**Files:**

- Create: `src/pins/PinFilters.tsx`, `e2e/filters.spec.ts`
- Modify: `src/pins/visible-pins.ts`, `src/pins/visible-pins.test.ts`, `src/pins/usePinsPanel.ts`,
  `src/pins/PinsPanel.tsx`, `src/pins/pins.css`, `src/i18n/fr.ts`

**Interfaces:**

- Produces: `visiblePins(pins: readonly Pin[], types: ReadonlySet<PinType>): Pin[]`, types cochés, triées par
  nom.
- Produces: `PinFilters({ types, onChange }: { types: ReadonlySet<PinType>; onChange: (types:
ReadonlySet<PinType>) => void })` : `<fieldset>`, légende « Types », une case par type dans l'ordre de
  `PIN_TYPES`, avec sa pastille.
- Le nombre du bouton, les marqueurs, la liste et l'export (tâche 7) partent des épingles visibles ; au départ,
  les sept types sont cochés.
- Produces: `fr.filters.legend` « Types », `fr.pins.noMatch` « Aucune épingle ne correspond aux filtres. ».

- [ ] **Step 1: Écrire les tests**

- `src/pins/visible-pins.test.ts` : `keeps only the checked types, sorted by name` (épaves « B » et « A »,
  danger « A » ; avec `{wreck}`, les épaves « A » puis « B ») et `shows nothing when no type is checked`.
- `e2e/filters.spec.ts`, visiteur ; `b` prépare sur `STACK` une épave `Filtre épave <taille> <horodatage>` et un
  danger `Filtre danger <taille> <horodatage>` :
  - `filters the map and the list by type` : `openPanel` ; les deux éléments de liste visibles ; décocher
    « Épave » retire l'élément et le marqueur de l'épave, garde le danger ; recocher les rend ;
  - `says when the filters hide every pin` : décocher les sept : « Aucune épingle ne correspond aux filtres. »,
    aucun `.pin-marker` dans `.map-area`.

- [ ] **Step 2: Constater l'échec, implémenter, vérifier, commiter**

Run: `npm run test` puis `npm run e2e -- e2e/filters.spec.ts`. Expected: FAIL, puis PASS après implémentation.
Filtre gardé dans `usePinsPanel` (`useState<ReadonlySet<PinType>>(() => new Set(PIN_TYPES))`). Run: `npm run
check`, puis `npm run e2e`. Commit : `Filter the pins by type`.

---

### Task 7: Export

**Files:**

- Create: `src/pins/export-csv.ts`, `src/pins/export-csv.test.ts`, `src/pins/export-geojson.ts`,
  `src/pins/export-geojson.test.ts`, `src/pins/export-file.ts`, `src/pins/export-file.test.ts`,
  `src/pins/PinExport.tsx`, `e2e/export.spec.ts`
- Modify: `src/lib/format.ts`, `src/lib/format.test.ts`, `src/pins/PinsPanel.tsx`, `src/pins/pins.css`,
  `src/i18n/fr.ts`

**Interfaces:**

- Produces: `zurichDay(instant: Date): string` dans `src/lib/format.ts`, date `AAAA-MM-JJ` à l'heure de Zurich.
- Produces: `pinsCsv(pins: readonly Pin[]): string`, `pinsGeoJson(pins: readonly Pin[]): string`,
  `exportFileName(siteId: string, now: Date, extension: "csv" | "geojson"): string`.
- Produces: `PinExport({ pins, siteId }: { pins: readonly Pin[]; siteId: string })` : boutons « Exporter en
  CSV » et « Exporter en GeoJSON », désactivés sans épingle affichée ; téléchargement par
  `URL.createObjectURL` et un lien `download`, types `text/csv;charset=utf-8` et `application/geo+json`.
- Produces: `fr.export` : `csv` « Exporter en CSV », `geoJson` « Exporter en GeoJSON », `modelSource` « Lue sur
  la carte (swissBATHY3D, swisstopo) », `measuredSource` « Mesurée en plongée », `attribution` « Profondeurs
  « model » : Source : Office fédéral de topographie swisstopo (swissBATHY3D) ».

- [ ] **Step 1: Écrire les tests unitaires**

Épingle de référence :

```ts
const PIN: Pin = {
  id: "p1",
  name: '=Épave; "la grande"',
  type: "wreck",
  point: { lat: 46.952388, lon: 6.873768 },
  depthM: 12.5,
  depthSource: "measured",
  note: "Ligne 1\nLigne 2",
  updatedAt: "2026-12-05T23:30:00+00:00",
  authorName: "Marin",
};
```

`src/pins/export-csv.test.ts` :

- `writes a CSV for a French spreadsheet` : `pinsCsv([PIN])` vaut exactement

```ts
"﻿nom;type;profondeur_m;source_profondeur;est_lv95;nord_lv95;latitude;longitude;note;modifiee_le\r\n" +
  '"\'=Épave; ""la grande""";Épave;12,5;Mesurée en plongée;2557001;1200301;46,952388;6,873768;"Ligne 1\nLigne 2";2026-12-06\r\n';
```

- `names swisstopo for a depth read on the map` : avec `depthSource: "model"`, le champ vaut « Lue sur la carte
  (swissBATHY3D, swisstopo) ».
- `leaves the depth empty when there is none` : sans profondeur, les deux champs sont vides.
- `neutralises every formula start` : un nom qui commence par `+`, `-`, `@`, une tabulation ou un retour chariot
  reçoit une apostrophe devant ; celui au retour chariot est aussi mis entre guillemets.

`src/pins/export-geojson.test.ts` :

- `writes a GeoJSON collection` : `JSON.parse(pinsGeoJson([PIN]))` vaut
  `{ type: "FeatureCollection", attribution: fr.export.attribution, features: [{ type: "Feature", geometry: {
type: "Point", coordinates: [6.873768, 46.952388] }, properties: { id: "p1", name: PIN.name, type: "wreck",
depth_m: 12.5, depth_source: "measured", note: PIN.note, lv95_e: 2557001, lv95_n: 1200301, updated_at:
"2026-12-05T23:30:00+00:00" } }] }`.
- `rounds coordinates to 6 decimals` : `{ lat: 46.95238849, lon: 6.87376851 }` donne `[6.873769, 46.952388]`.

`src/pins/export-file.test.ts` : `exportFileName("boudry", new Date("2026-12-05T23:30:00Z"), "csv")` vaut
`"divercity-boudry-2026-12-06.csv"`. `src/lib/format.test.ts` : `zurichDay(new Date("2026-07-14T22:30:00Z"))`
vaut `"2026-07-15"`.

- [ ] **Step 2: Écrire les tests de bout en bout**

`e2e/export.spec.ts`, visiteur ; `b` prépare sur `STACK` un danger `Export danger <taille> <horodatage>` (8 m
`measured`, note « Chaîne ») et une épave `Export épave <taille> <horodatage>`. Filtre réduit à « Danger »,
puis :

- `exports the shown pins as CSV` : fichier nommé `/^divercity-boudry-\d{4}-\d{2}-\d{2}\.csv$/`, qui commence par
  le BOM et l'en-tête, contient une ligne qui commence par `Export danger <…>;Danger;8,0;Mesurée en plongée;` et
  aucune ligne `Export épave`.
- `exports the shown pins as GeoJSON` : fichier `.geojson` ; une entité au nom du danger, `type` `"hazard"`,
  coordonnées à 1e-6 près de `lv95ToWgs84(STACK)` ; aucune entité au nom de l'épave.

- [ ] **Step 3: Constater l'échec, implémenter, vérifier, commiter**

Run: `npm run test` puis `npm run e2e -- e2e/export.spec.ts`. Expected: FAIL, puis PASS. Ordre de construction
d'un champ CSV : neutraliser la formule, puis entourer de guillemets si le champ contient `;`, `"`, `\n` ou `\r`,
guillemets doublés. Toute ligne finit par `\r\n`. LV95 arrondi au mètre, sans séparateur ; latitude et longitude
à 6 décimales, profondeur au dixième, virgule décimale. Run: `npm run check`, puis `npm run e2e`. Commit :
`Export the shown pins as CSV and GeoJSON`.

---

### Task 8: Mode pose

**Files:**

- Create: `src/map/PlacementBar.tsx`, `src/pins/useSessionUser.ts`, `src/pins/draft.ts`, `src/pins/draft.test.ts`,
  `src/pins/PinEditor.tsx`, `e2e/placement.spec.ts`
- Modify: `src/map/MapView.tsx`, `src/map/map.css`, `src/pins/panel-state.ts`, `src/pins/panel-state.test.ts`,
  `src/pins/markers.ts`, `src/pins/markers.test.ts`, `src/pins/usePinsPanel.ts`, `src/pins/PinsPanel.tsx`,
  `src/App.tsx`, `src/i18n/fr.ts`, `e2e/pointer.ts`, `e2e/spots.ts`

**Interfaces:**

- Produces: `MapView` reçoit `placing: boolean`, `onPlace: ((place: MapPlace) => void) | null` (`null` pour un
  visiteur) et `onPlacingCancel: () => void`, avec `export type MapPlace = { point: Wgs84; depthM: number | null
}`. En mode pose :
  - `PlacementBar` : région « Pose d'une épingle » avec « Touchez la carte à l'endroit de l'épingle. »,
    « Placer au centre » (qui prend le focus) et « Annuler » ; sous les commandes du haut, à `top: 60px` si la
    carte fait au moins 728 px, `112px` sinon ;
  - une croix au centre de la carte ; les marqueurs ignorent le pointeur (`pointer-events: none`) ;
  - un clic ou un toucher lit la profondeur du point (`readBoudryDepth`) et appelle `onPlace`, sans lecture de
    profondeur affichée ; « Placer au centre » fait de même au centre ; Échap vaut « Annuler ».
- Produces: `useSessionUser(): string | null | undefined` (par `watchAccount`, `undefined` tant que la session
  n'est pas lue).
- Produces: dans `src/pins/draft.ts`, `type Place = { point: Wgs84; depthM: number | null }`,
  `type PinDraft = { name: string; type: PinType | ""; point: Wgs84; depthText: string; depthSource:
DepthSource | null; note: string }` et `newDraft(place: Place): PinDraft` : profondeur du modèle arrondie au
  dixième, en texte (`"12.3"`), source `"model"` ; aucune profondeur ni source si `depthM` est `null` ou si
  l'arrondi est sous 0,1.
- Produces: dans `src/pins/panel-state.ts` :

```ts
export type Editor = { pinId: string | null; base: Pin | null; draft: PinDraft };
export type PanelView = { kind: "list" } | { kind: "sheet"; pinId: string } | { kind: "editor"; editor: Editor };
export type Notice = "finishEditing"; // later tasks add their own
// PanelState gains: placing: "new" | "move" | null; notice: Notice | null
export function startPlacing(state: PanelState, purpose: "new" | "move"): PanelState;
export function cancelPlacing(state: PanelState): PanelState;
export function placed(state: PanelState, place: Place): PanelState;
export function cancelEditor(state: PanelState): PanelState;
```

  - `startPlacing` : `placing` vaut le but, `open: false`, `notice: null` ;
  - `cancelPlacing` : `placing: null`, `open: true`, vue inchangée ;
  - `placed` avec `placing === "new"` : formulaire `{ pinId: null, base: null, draft: newDraft(place) }`,
    `placing: null`, `open: true` ;
  - `cancelEditor` : la liste pour une nouvelle épingle (la fiche pour une épingle existante, tâche 10) ;
  - `selectPin` pendant un formulaire : vue inchangée, `notice: "finishEditing"`.
- Produces: `pinMarkers(pins, selectedId, draft: { pinId: string | null; point: Wgs84; type: PinType | "" } |
null)` : pour une nouvelle épingle, un marqueur de plus `{ id: "draft", name et label « Nouvelle épingle »,
couleur du type ou de « Autre », selected: true }` ; pour une épingle existante, son marqueur au point du
  brouillon, choisi. `selectMarker("draft")` ne fait rien.
- Produces: `PinsBoard` gagne `placing: boolean`, `place: ((place: Place) => void) | null` et
  `cancelPlacing: () => void`, passés par `App` à `MapView`.
- Produces: `PinEditor`, d'abord réduit à un `<form>` : `<h3 tabIndex={-1}>` « Nouvelle épingle » qui prend le
  focus, « Position (LV95) » et sa valeur, « Annuler ». La tâche 9 ajoute les champs.
- Produces: `PinsPanel` : plongeur (`userId` texte), « Ajouter une épingle » en haut ; visiteur (`null`),
  « Connectez-vous pour ajouter ou modifier des épingles. » ; session inconnue, ni l'un ni l'autre. L'avis
  `finishEditing` s'affiche au-dessus du formulaire. Le formulaire reste affiché quelle que soit la session : une
  déconnexion pendant la saisie ne la perd pas, et une reconnexion depuis un autre onglet la retrouve.
- Produces: dans `e2e/pointer.ts`, `tapAt(page: Page, point: Lv95): Promise<void>` (toucher sur écran tactile,
  clic sinon, à `screenPosition`) et `readLv95(text: string): Lv95` (lit « 2'557'000, 1'200'300 »).
- Produces: `SPOTS.create` = phone `{ e: 2_557_200, n: 1_199_900 }`, tablet `{ e: 2_557_500, n: 1_199_900 }`,
  desktop `{ e: 2_557_200, n: 1_199_500 }`, dans l'eau : vérifier que la lecture de profondeur y donne une valeur.
- Produces: textes `fr.pins.add` « Ajouter une épingle », `fr.pins.signInToEdit` « Connectez-vous pour ajouter ou
  modifier des épingles. », `fr.pins.finishEditing` « Enregistrez ou annulez d'abord la saisie en cours. » ;
  `fr.placement` : `label` « Pose d'une épingle », `prompt` « Touchez la carte à l'endroit de l'épingle. »,
  `centre` « Placer au centre », `cancel` « Annuler » ; `fr.editor` : `newTitle` « Nouvelle épingle »,
  `position` « Position (LV95) », `cancel` « Annuler », `draftMarker` « Nouvelle épingle ».

- [ ] **Step 1: Écrire les tests unitaires**

- `src/pins/draft.test.ts`, `newDraft` : `depthM` 12.345 donne `"12.3"` et `"model"`, nom, type et note vides ;
  `null` donne `""` et `null` ; 0.04 donne `""` et `null` ; 0.06 donne `"0.1"` et `"model"`.
- `src/pins/panel-state.test.ts` : les règles de `startPlacing`, `cancelPlacing`, `placed` (`"new"`),
  `cancelEditor` (nouvelle épingle) et `selectPin` pendant un formulaire, ci-dessus.
- `src/pins/markers.test.ts` : marqueur « Nouvelle épingle » d'une nouvelle épingle (couleur du type, ou de
  « Autre » sans type) ; marqueur d'une épingle existante déplacé au point du brouillon.

- [ ] **Step 2: Écrire les tests de bout en bout**

`e2e/placement.spec.ts`, plongeur `a` sauf mention :

- `places a new pin where the diver taps` : `openPanel`, « Ajouter une épingle », le bandeau montre « Touchez la
  carte à l'endroit de l'épingle. » ; `tapAt(SPOTS.create[taille])` ; titre « Nouvelle épingle » ; position lue
  par `readLv95` à 10 m au plus du point ; un marqueur « Nouvelle épingle » dans `.map-area`.
- `places a new pin over an existing marker` : `b` prépare une épingle à `SPOTS.create[taille]` ; `a` passe en
  mode pose et touche ce point : le formulaire « Nouvelle épingle » s'ouvre, pas la fiche de l'épingle de `b`.
- `places a new pin at the centre after moving the map with the keyboard` : « Ajouter une épingle » ; focus sur
  `.maplibregl-canvas`, deux fois `ArrowRight`, fin du mouvement attendue ; « Placer au centre » ; position à
  l'est d'au moins 300 m de 2 557 001, et à 20 m près de 1 200 301 au nord.
- `cancels the placement` : « Annuler » : plus de bandeau, « Ajouter une épingle » visible, aucun marqueur
  « Nouvelle épingle ».
- `offers no placement to a visitor` : visiteur : « Connectez-vous pour ajouter ou modifier des épingles. », pas
  de bouton « Ajouter une épingle ».

- [ ] **Step 3: Constater l'échec, implémenter, vérifier, commiter**

Run: `npm run test` puis `npm run e2e -- e2e/placement.spec.ts`. Expected: FAIL, puis PASS. Run: `npm run
check`, puis `npm run e2e`. Commit : `Let divers place a new pin on the map`.

---

### Task 9: Création

**Files:**

- Create: `src/data/write-result.ts`, `src/data/write-result.test.ts`, `src/pins/DepthFields.tsx`,
  `e2e/create.spec.ts`
- Modify: `src/data/pin-row.ts`, `src/data/pins-repository.ts`, `src/pins/draft.ts`, `src/pins/draft.test.ts`,
  `src/pins/PinEditor.tsx`, `src/pins/panel-state.ts`, `src/pins/panel-state.test.ts`, `src/pins/usePinsPanel.ts`,
  `src/i18n/fr.ts`, `e2e/pins-api.ts`

**Interfaces:**

- Produces: `type PinFields = { name: string; type: PinType; point: Wgs84; depthM: number | null; depthSource:
DepthSource | null; note: string }` dans `src/data/pin-row.ts`.
- Produces: dans `src/data/write-result.ts`, module sans client Supabase :
  `type WriteFailure = "conflict" | "refused" | "limited" | "signed-out" | "failed"`,
  `type WriteResult = { status: "saved"; id: string } | { status: WriteFailure }` et
  `writeResult(answer: { error: { code: string } | null; status: number; rows: readonly { id: string }[] | null
}): WriteResult`.
- Produces: `createPin(siteId: string, fields: PinFields): Promise<WriteResult>` : `insert(…).select("id")`,
  position `ewktPoint`, exception réseau donne `failed`.
- Produces: dans `src/pins/draft.ts`, `depthEdited(draft: PinDraft, text: string): PinDraft` (texte vide :
  source `null` ; sinon `"measured"`) et `fieldsFromDraft(draft: PinDraft): PinFields | null` (nom sans espaces
  de début et de fin ; type vide donne `null` ; profondeur lue en nombre arrondi au dixième, vide donne `null`).
- Produces: `Editor` gagne `failure: WriteFailure | null` ; `editDraft(state: PanelState, draft: PinDraft):
PanelState` (remplace le brouillon, efface l'échec), `saveFailed(state: PanelState, failure: WriteFailure):
PanelState` (brouillon gardé), `saved(state: PanelState, pin: Pin): PanelState` (fiche de l'épingle, panneau
  ouvert, centrage).
- Produces: `PinEditor` complet : « Nom » (`required`, `maxLength={80}`), « Type » (`<select required>`, première
  option vide « Choisir un type », puis `PIN_TYPES`), `DepthFields` (« Profondeur (m) » en
  `type="number" step="0.1" min="0.1" max="999.9" inputMode="decimal"` ; « Source de la profondeur » en deux
  boutons radio « Lue sur la carte » et « Mesurée en plongée », désactivés sans profondeur, requis avec), « Note »
  (`maxLength={2000}`), position, puis « Enregistrer » (désactivé pendant l'envoi) et « Annuler ». Message
  d'échec en `role="alert"` au-dessus des boutons.
- Enchaînement : `fieldsFromDraft`, `createPin`, puis rechargement des épingles et `saved` avec l'épingle
  rechargée (la liste si elle manque) ; un échec appelle `saveFailed`.
- Produces: `pinIdByName(request: APIRequestContext, token: string, name: string): Promise<string>` dans
  `e2e/pins-api.ts`.
- Produces: textes `fr.editor` : `name` « Nom », `type` « Type », `chooseType` « Choisir un type », `depth`
  « Profondeur (m) », `depthSource` « Source de la profondeur », `model` « Lue sur la carte », `measured`
  « Mesurée en plongée », `note` « Note », `save` « Enregistrer », `refused` « Vérifiez le nom (1 à
  80 caractères, sans caractère invisible) et la note (2 000 caractères au plus). », `limited` « Trop de
  modifications en peu de temps. Réessayez dans quelques minutes. », `signedOut` « Votre session a expiré.
  Reconnectez-vous, puis enregistrez à nouveau. », `failed` « Enregistrement impossible. Réessayez dans un
  moment. ».

- [ ] **Step 1: Écrire les tests unitaires**

- `src/data/write-result.test.ts` : une ligne `{ id: "p1" }` donne `saved` `p1` ; aucune ligne sans erreur donne
  `conflict` ; code `23514` donne `refused` ; `PT429` donne `limited` ; statut 401 (quel que soit le code) et
  code `42501` donnent `signed-out` ; code `XX000` au statut 500 et statut 0 au code vide donnent `failed`.
- `src/pins/draft.test.ts` : `depthEdited` avec `"21.4"` donne `"measured"`, avec `""` donne `null` ;
  `fieldsFromDraft` retire les espaces du nom (`"  Épave  "` donne `"Épave"`), lit `"12.34"` en 12.3, `""` en
  `null`, et rend `null` sans type.
- `src/pins/panel-state.test.ts` : `saveFailed` garde le brouillon ; `editDraft` efface l'échec ; `saved` ouvre
  la fiche et demande le centrage.

- [ ] **Step 2: Écrire les tests de bout en bout**

`e2e/create.spec.ts`, plongeur `a`, épingles enregistrées supprimées en fin de test (`pinIdByName`) :

- `creates a pin with the depth read on the map` : `openPanel`, « Ajouter une épingle »,
  `tapAt(SPOTS.create[taille])` ; « Profondeur (m) » correspond à `/^\d+(\.\d)?$/`, « Lue sur la carte »
  cochée ; nom `Création <taille> <horodatage>`, type « Épave », note « Bouée jaune » ; « Enregistrer » ; titre
  de fiche au nom, « (lue sur la carte) », `Modifiée le … par <pseudonyme de a>`, marqueur visible.
- `marks a typed depth as measured` : après la pose, « 21.4 » coche « Mesurée en plongée » ; champ vidé, les deux
  choix sont décochés et désactivés. Rien n'est enregistré.
- `refuses an invisible character and keeps the input` : nom `Épave​ <horodatage>`, type « Autre »,
  « Enregistrer » : « Vérifiez le nom (1 à 80 caractères, sans caractère invisible) et la note (2 000 caractères
  au plus). », champ inchangé, titre toujours « Nouvelle épingle ».

- [ ] **Step 3: Constater l'échec, implémenter, vérifier, commiter**

Run: `npm run test` puis `npm run e2e -- e2e/create.spec.ts`. Expected: FAIL, puis PASS. Run: `npm run check`,
puis `npm run e2e`. Commit : `Let divers create a pin`.

---

### Task 10: Modification, déplacement, appui long

**Files:**

- Create: `src/map/long-press.ts`, `src/map/long-press.test.ts`, `e2e/edit.spec.ts`
- Modify: `src/data/pins-repository.ts`, `src/pins/draft.ts`, `src/pins/draft.test.ts`, `src/pins/panel-state.ts`,
  `src/pins/panel-state.test.ts`, `src/pins/PinEditor.tsx`, `src/pins/PinSheet.tsx`, `src/pins/usePinsPanel.ts`,
  `src/map/MapView.tsx`, `src/i18n/fr.ts`, `e2e/pointer.ts`, `e2e/spots.ts`

**Interfaces:**

- Produces: `updatePin(pin: Pin, fields: PinFields): Promise<WriteResult>` :
  `update(…).eq("id", pin.id).eq("updated_at", pin.updatedAt).select("id")`.
- Produces: `draftFromPin(pin: Pin): PinDraft` (profondeur 12.5 en `"12.5"`) et `movedDraft(draft: PinDraft,
place: Place): PinDraft` (nouveau point ; source `"model"` : profondeur relue comme `newDraft`, ou aucune ;
  sinon profondeur et source inchangées).
- Produces: `openEditor(state: PanelState, pin: Pin): PanelState` ; `placed` traite aussi `placing === "move"`
  (brouillon déplacé, formulaire gardé, panneau ouvert) et `placing === null`, l'appui long : nouveau formulaire
  hors d'un formulaire, avis `finishEditing` pendant un formulaire ; `cancelEditor` d'une épingle existante
  rouvre sa fiche.
- Produces: `PinSheet` : « Modifier » pour un plongeur ; `PinEditor` : titre « Modifier l'épingle » pour une
  épingle existante, « Déplacer » à côté de la position (`startPlacing("move")`).
- Produces: dans `src/map/long-press.ts`, `LONG_PRESS_MS = 500`, `LONG_PRESS_TOLERANCE_PX = 10` et
  `startLongPress(x: number, y: number, onLongPress: () => void): { move: (x: number, y: number) => void;
cancel: () => void }`.
- Produces: `MapView` hors mode pose, si `onPlace` n'est pas `null` : un doigt posé `LONG_PRESS_MS` sans bouger de
  plus de `LONG_PRESS_TOLERANCE_PX` lit la profondeur du point touché puis appelle `onPlace` ; un second doigt, un
  mouvement ou la fin du toucher annule.
- Produces: `longPressAt(page: Page, point: Lv95): Promise<void>` dans `e2e/pointer.ts`, par
  `Input.dispatchTouchEvent` du protocole Chrome (`touchStart`, 700 ms, `touchEnd`).
- Produces: `SPOTS.move` = phone `{ e: 2_557_500, n: 1_199_500 }`, tablet `{ e: 2_556_900, n: 1_199_600 }`,
  desktop `{ e: 2_556_900, n: 1_199_900 }`, en eau profonde ; `LONG_PRESS_SPOTS` = phone
  `{ e: 2_557_200, n: 1_200_100 }`, tablet `{ e: 2_557_500, n: 1_200_100 }`.
- Produces: textes `fr.pins.edit` « Modifier », `fr.editor.editTitle` « Modifier l'épingle »,
  `fr.editor.move` « Déplacer ».

- [ ] **Step 1: Écrire les tests unitaires**

- `src/map/long-press.test.ts`, minuterie simulée (`vi.useFakeTimers`) : déclenche à 500 ms, pas à 499 ;
  déclenche encore après un mouvement de 9 px, plus après 11 px ; `cancel` avant 500 ms empêche le déclenchement.
- `src/pins/draft.test.ts` : `draftFromPin` (12.5 en `"12.5"`, sans profondeur `""`) ; `movedDraft` (source
  `model` : profondeur relue, ou aucune ; `measured` : inchangée).
- `src/pins/panel-state.test.ts` : `openEditor` ; `startPlacing("move")` garde le formulaire et replie le
  panneau ; `placed` pendant un déplacement ; appui long hors et pendant un formulaire ; `cancelEditor` d'une
  épingle existante.

- [ ] **Step 2: Écrire les tests de bout en bout**

`e2e/edit.spec.ts`, épingles préparées par `b` sur `STACK`, gestes de `a` :

- `edits a pin and shows the new version` : « Modifier » ouvre « Modifier l'épingle » ; nouveau nom et note
  « Revue » ; « Enregistrer » ; fiche au nouveau nom, `par <pseudonyme de a>`.
- `moves a pin and reads its model depth again` : épingle à 5 m `model` ; « Modifier », « Déplacer »,
  `tapAt(SPOTS.move[taille])` ; position à 10 m du point ; profondeur non vide et différente de « 5.0 » ;
  « Enregistrer » ; position de la fiche à 10 m du point.
- `keeps a measured depth when moving` : épingle à 12,5 m `measured` ; « Déplacer », `tapAt` ; « 12.5 » et
  « Mesurée en plongée » restent ; « Annuler ».
- `places a pin with a long press` (projets tactiles, `test.skip` sur ordinateur) :
  `longPressAt(LONG_PRESS_SPOTS[taille])` ; formulaire « Nouvelle épingle », position à 10 m du point ;
  « Annuler ».
- `ignores a long press from a visitor` (projets tactiles) : aucun formulaire.

- [ ] **Step 3: Constater l'échec, implémenter, vérifier, commiter**

Run: `npm run test` puis `npm run e2e -- e2e/edit.spec.ts`. Expected: FAIL, puis PASS. Run: `npm run check`,
puis `npm run e2e`. Commit : `Let divers edit, move and long-press pins`.

---

### Task 11: Conflits

**Files:**

- Create: `src/pins/changed-fields.ts`, `src/pins/changed-fields.test.ts`, `e2e/conflict.spec.ts`
- Modify: `src/pins/panel-state.ts`, `src/pins/panel-state.test.ts`, `src/pins/PinEditor.tsx`,
  `src/pins/usePinsPanel.ts`, `src/i18n/fr.ts`, `e2e/pins-api.ts`

**Interfaces:**

- Produces: `type PinField = "name" | "type" | "position" | "depth" | "note"` et `changedFields(before: Pin,
after: Pin): PinField[]`, dans cet ordre ; position comparée en latitude et longitude, profondeur en valeur et en
  source.
- Produces: `type Conflict = { kind: "changed"; fields: PinField[] } | { kind: "deleted" }`, `Editor` gagne
  `conflict: Conflict | null`, et `conflicted(state: PanelState, fresh: Pin | null): PanelState` : avec la
  version rechargée, `base` la remplace et `conflict` nomme les champs changés depuis l'ancienne `base` ; sans
  elle, `{ kind: "deleted" }`. Le brouillon reste.
- Enchaînement : `updatePin` donne `conflict`, puis rechargement, recherche de l'épingle, `conflicted`. Le
  prochain « Enregistrer » part de la `base` rechargée.
- Produces: `PinEditor` : message de conflit au-dessus des champs ; `deleted` désactive « Enregistrer ».
- Produces: `updatePinAs(request: APIRequestContext, token: string, id: string, patch: { name?: string; note?:
string }): Promise<void>` dans `e2e/pins-api.ts`.
- Produces: textes `fr.editor.changed(fields: string)` « Quelqu'un a modifié cette épingle pendant que vous
  l'éditiez ({fields}). Votre saisie est gardée : « Enregistrer » remplacera sa version, « Annuler » affichera la
  sienne. », `fr.editor.deletedMeanwhile` « Cette épingle a été supprimée entre-temps : votre saisie ne peut plus
  être enregistrée. », `fr.editor.fieldNames` : `name` « nom », `type` « type », `position` « position »,
  `depth` « profondeur », `note` « note », joints par « , ».

- [ ] **Step 1: Écrire les tests**

- `src/pins/changed-fields.test.ts` : même épingle, `[]` ; nom et note changés, `["name", "note"]` ; déplacée,
  `["position"]` ; seule la source changée, `["depth"]`.
- `src/pins/panel-state.test.ts` : `conflicted` avec et sans version rechargée.
- `e2e/conflict.spec.ts`, `b` prépare sur `STACK`, `a` modifie à l'écran, `b` intervient par l'API :
  - `warns about a change made meanwhile and keeps the input` : `a` ouvre « Modifier », note « Version A » ; `b`
    change la note en « Version B » ; « Enregistrer » : le message nomme « note », le champ garde « Version A » ;
    « Enregistrer » : fiche avec « Version A » ;
  - `keeps the input of a pin deleted meanwhile` : `a` ouvre « Modifier », note « Version A » ; `b` supprime
    l'épingle ; « Enregistrer » : « Cette épingle a été supprimée entre-temps : votre saisie ne peut plus être
    enregistrée. », note « Version A », « Enregistrer » désactivé.

- [ ] **Step 2: Constater l'échec, implémenter, vérifier, commiter**

Run: `npm run test` puis `npm run e2e -- e2e/conflict.spec.ts`. Expected: FAIL, puis PASS. Run: `npm run
check`, puis `npm run e2e`. Commit : `Warn divers about changes made while they edit`.

---

### Task 12: Suppression, « Mes suppressions », réception

**Files:**

- Create: `src/pins/MyDeletions.tsx`, `e2e/deletion.spec.ts`, `e2e/acceptance.spec.ts`
- Modify: `src/data/pins-repository.ts`, `src/pins/panel-state.ts`, `src/pins/panel-state.test.ts`,
  `src/pins/PinSheet.tsx`, `src/pins/PinsPanel.tsx`, `src/pins/usePinsPanel.ts`, `src/pins/pins.css`,
  `src/i18n/fr.ts`, `e2e/pins-api.ts`, `docs/administration.md`

**Interfaces:**

- Produces: `removePin(pin: Pin): Promise<WriteResult>` (`deleted_at` posé, filtre `updated_at`),
  `restorePin(pin: Pin): Promise<WriteResult>` (`deleted_at: null`, filtre `updated_at`) et
  `listMyDeletedPins(siteId: string, userId: string): Promise<Pin[] | null>` (supprimées dont `updated_by` est
  le plongeur, la plus récente d'abord).
- Produces: la fiche gagne `confirmingDelete: boolean` ; `askDelete`, `keepPin`, `removed` (liste, avis
  `"removed"`), `restored(state: PanelState, pin: Pin)` (fiche, centrage, panneau ouvert) et `writeChanged`
  (avis `"changed"`), toutes `(state: PanelState, …) => PanelState`. `Notice` gagne `"removed"` et `"changed"`.
- Produces: `PinSheet` : « Supprimer » pour un plongeur, puis « Supprimer cette épingle ? » avec « Supprimer » et
  « Garder », dans la fiche. `MyDeletions({ pins, onRestore })` : titre « Mes suppressions », chaque épingle avec
  « Remettre en ligne », sous la liste quand le plongeur en a.
- Enchaînement : après chaque écriture réussie, les épingles et « Mes suppressions » sont relues ; un conflit de
  suppression ou de remise en ligne recharge et affiche l'avis `"changed"`.
- Produces: `revisionsOf(request: APIRequestContext, token: string, pinId: string): Promise<{ action: string;
note: string; changedBy: string | null }[]>` (par `id` croissant) et `userIdOf(token: string): string`, dans
  `e2e/pins-api.ts`.
- Produces: textes `fr.pins.remove` « Supprimer » ; `fr.deletion` : `confirm` « Supprimer cette épingle ? »,
  `remove` « Supprimer », `keep` « Garder », `removed` « Épingle supprimée. Vous pouvez la remettre en ligne depuis
  « Mes suppressions ». », `myDeletions` « Mes suppressions », `restore` « Remettre en ligne », `changed` « Cette
  épingle a changé entre-temps. Vérifiez-la avant de recommencer. ».
- `docs/administration.md` : un plongeur remet en ligne sa suppression depuis « Mes suppressions ».

- [ ] **Step 1: Écrire les tests**

- `src/pins/panel-state.test.ts` : `askDelete` et `keepPin` ; `removed` revient à la liste avec l'avis ;
  `restored` ouvre la fiche ; `writeChanged` pose l'avis.
- `e2e/deletion.spec.ts`, `b` prépare `Suppression <taille> <horodatage>` sur `STACK`, `a` agit :
  - `deletes a pin and brings it back` : fiche, « Supprimer », « Supprimer cette épingle ? », « Supprimer » ;
    « Épingle supprimée. … » ; plus d'élément de liste ni de marqueur ; « Mes suppressions » la montre ; un
    visiteur (page par défaut) ne la voit pas ; « Remettre en ligne » ouvre sa fiche ; le visiteur la voit après
    rechargement ;
  - `keeps the pin when the diver changes their mind` : « Supprimer » puis « Garder » : la fiche reste, l'épingle
    aussi.
- `e2e/acceptance.spec.ts` : `keeps the previous version when a second diver edits a pin` : `a` crée par l'API
  `Réception <taille> <horodatage>`, note « Version A » ; `b` l'ouvre à l'écran, « Modifier », note « Version B »,
  « Enregistrer », fiche avec « Version B » ; `revisionsOf` (jeton de `b`) rend `create` avec « Version A » et
  `changedBy` = `userIdOf(jeton de a)`, puis `update` avec « Version B » et `changedBy` = `userIdOf(jeton de b)`.

- [ ] **Step 2: Constater l'échec, implémenter, vérifier, commiter**

Run: `npm run test` puis `npm run e2e -- e2e/deletion.spec.ts e2e/acceptance.spec.ts`. Expected: FAIL, puis
PASS. Run: `npm run check`, puis `npm run e2e`. Commit : `Let divers delete pins and restore their deletions`.
