# Étape 2, carte : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un site local qui montre la carte de Boudry : isobathes étiquetées, couleurs de profondeur, profondeur et
coordonnées sous le pointeur, trois vues.

**Architecture:** Application Vite et React. Tout ce qui touche à MapLibre, react-map-gl et pmtiles vit dans
`src/map/`. Le style de la carte est une fonction pure de la vue choisie, testée sans navigateur. La profondeur est
lue par le site dans la tuile z16 de `depth.pmtiles` ; le calcul pur (décodage, position dans la tuile, mise en
forme) vit dans `src/lib/`. Playwright vérifie le résultat sur trois tailles d'écran, en local.

**Tech Stack:** Vite 8.4, React 19.3, TypeScript strict, maplibre-gl 6.21, react-map-gl 8.1, pmtiles 4.5 ; Vitest 5 ;
Playwright 1.65 avec Chromium.

**Spec:** `docs/superpowers/specs/2026-12-04-etape-2-carte-design.md`

## Global Constraints

- Code, identifiants, commentaires et messages de commit en anglais. Textes de l'interface en français, seulement
  dans `src/i18n/fr.ts`. Documentation en français.
- Fichier de 200 lignes au plus, fonction de 50 lignes au plus, complexité 10, imbrication 3, 4 paramètres
  (ESLint, dans `src/`). Ne jamais désactiver une règle ni un test.
- Pas de `any`, pas de `as` pour contourner le typage (`as const` et `satisfies` sont permis).
- Unités dans les noms : `depthM`, `heightM`, `tileSizePx`.
- `maplibre-gl`, `react-map-gl` et `pmtiles`, sous-chemins compris, ne s'importent que dans `src/map/`.
  `src/lib/` reste pur : ni React, ni MapLibre, ni Supabase.
- Dépendances, et aucune autre : `react@19.3.1`, `react-dom@19.3.1`, `maplibre-gl@6.21.0`, `react-map-gl@8.1.3`,
  `pmtiles@4.5.0` ; en développement `vite@8.4.1`, `@types/react@19.3.3`, `@types/react-dom@19.3.0`,
  `@playwright/test@1.65.2`. Installées avec `npm install`, plages `^` comme les dépendances existantes.
- Mention exacte, espaces ordinaires : `Source : Office fédéral de topographie swisstopo`.
- Tuiles du site : `/tiles/boudry/isobaths.pmtiles` et `/tiles/boudry/depth.pmtiles`, fichiers locaux dans
  `public/tiles/boudry/`, jamais dans Git.
- Vue initiale : longitude 6.873768, latitude 46.952388, zoom 14 ; zoom de 10 à 18.
- Le site ne contacte que lui-même et `wmts.geo.admin.ch`.
- Profondeur : tuile z16 de 512 px, pixel `floor(fraction × 512)`, `h = −10000 + (R × 65536 + G × 256 + B) × 0.1`
  arrondi au dixième ; profondeur `−h` si `h < 0`, sinon absente (`null`), jamais 0.
- Affichage : « 121,4 m » ; LV95 « 2'557'400, 1'199'700 » ; profondeur absente « — ».
- Vitest seulement pour `src/**/*.test.ts`. Playwright dans `e2e/`, en local, jamais en CI.
- `npm run check` passe à la fin de chaque tâche ; `npm run e2e` aussi à partir de la tâche 2.
- Chaque demande de fusion reste sous 400 lignes modifiées, hors `package-lock.json` et fichier binaire de glyphes.
- Chaque message de commit se termine par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Chaque
  description de demande de fusion, en français, se termine par
  `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.

## Review Focus

1. Pointeur sur la terre, dans un trou de données ou hors de l'emprise : « — », jamais « 0,0 m ». Tests aux
   tâches 5, 6 et 7.
2. `depth.pmtiles` absent ou illisible : « — », aucune erreur non rattrapée, la carte reste affichée. Tests aux
   tâches 6 et 7.
3. Téléphone : la mention swisstopo reste visible après un déplacement de la carte. Test à la tâche 2.
4. Souris rapide : une lecture ancienne qui arrive après une plus récente ne la remplace pas. Test à la tâche 6.
5. Écran tactile, sans survol : un toucher donne la lecture et un repère. Test à la tâche 7.

## Demandes de fusion

| Demande | Branche, empilée sur la précédente | Tâches |
| --- | --- | --- |
| Conception et plan | `step-2-design`, depuis `main` | 0 |
| 2a, squelette | `step-2a-shell` | 1, 2 |
| 2b, isobathes | `step-2b-isobaths` | 3, 4 |
| 2c, lecture | `step-2c-reading` | 5, 6 |
| 2d, affichage | `step-2d-readout` | 7 |
| 2e, vues | `step-2e-views` | 8, 9 |

## Préparation, faite par le contrôleur avant la tâche 1

- `public/tiles/boudry/isobaths.pmtiles` et `depth.pmtiles` copiés depuis `data/boudry/` du dépôt principal.
- Chromium de Playwright installé (`npx playwright install chromium`).

---

### Task 0: Conception et plan

Commit de la conception et de ce plan sur `step-2-design`. Fait par le contrôleur.

---

### Task 1: Squelette du site et carte grise sur Boudry

**Files:**
- Modify: `package.json`, `tsconfig.json`, `eslint.config.js`, `.gitignore`
- Create: `vite.config.ts`, `index.html`, `src/main.tsx`, `src/app.css`, `src/i18n/fr.ts`
- Create: `src/map/site.ts`, `src/map/setup.ts`, `src/map/basemaps.ts`, `src/map/style.ts`, `src/map/MapView.tsx`
- Test: `src/map/style.test.ts`

**Interfaces:**
- Produces: `fr` dans `src/i18n/fr.ts`, objet `as const`, d'abord `{ attribution: "Source : Office fédéral de
  topographie swisstopo" }`, complété par les tâches suivantes.
- Produces: `BOUDRY = { tilesPath: "/tiles/boudry", center: { lat: 46.952388, lon: 6.873768 }, zoom: 14 } as const`,
  `MIN_ZOOM = 10`, `MAX_ZOOM = 18` dans `src/map/site.ts` ; `center` satisfait `Wgs84` de `src/lib/coords.ts`.
- Produces: `swisstopoSource(layer: string, maxzoom: number): RasterSourceSpecification` dans `basemaps.ts`.
- Produces: `mapStyle(origin: string): StyleSpecification` dans `style.ts`. `origin` vaut
  `window.location.origin` dans le site, `"https://example.test"` dans les tests.
- Produces: `MapView()` dans `MapView.tsx`.

- [ ] **Step 1: Installer et configurer**

  - `npm install react@19.3.1 react-dom@19.3.1 maplibre-gl@6.21.0 react-map-gl@8.1.3 pmtiles@4.5.0` puis
    `npm install -D vite@8.4.1 @types/react@19.3.3 @types/react-dom@19.3.0`.
  - Scripts : `"dev": "vite"`, `"build": "vite build"`, `"preview": "vite preview"`.
  - `tsconfig.json` : `"jsx": "react-jsx"`, `"types": ["vite/client"]`,
    `"include": ["src", "e2e", "vite.config.ts", "playwright.config.ts"]`.
  - `vite.config.ts` : `defineConfig` de `vitest/config`, `test: { include: ["src/**/*.test.ts"] }`. Pas de
    module React pour Vite : la maquette a montré que le JSX se compile sans lui.
  - `eslint.config.js` : `no-restricted-imports` passe de `paths` à `patterns`, avec
    `group: ["maplibre-gl", "maplibre-gl/**", "react-map-gl", "react-map-gl/**", "pmtiles", "pmtiles/**"]` et
    `group: ["@supabase/supabase-js", "@supabase/supabase-js/**"]`, messages inchangés, mêmes exceptions pour
    `src/map/` et `src/data/`.
  - `.gitignore` : `public/tiles/`, `test-results/`, `playwright-report/`, chacun sous un commentaire en français.

- [ ] **Step 2: Vérifier la frontière d'ESLint**

  Créer un fichier temporaire `src/pins/probe.ts` contenant `import Map from "react-map-gl/maplibre";` et
  `export { Map };`, lancer `npx eslint src/pins/probe.ts`.
  Expected: erreur `no-restricted-imports` avec le message « Only src/map/ talks to the map libraries ».
  Supprimer le fichier.

- [ ] **Step 3: Écrire les tests du style**

```ts
// src/map/style.test.ts
const style = mapStyle("https://example.test");

it("shows the grey national map of swisstopo", () => {
  expect(style.sources.basemap).toEqual({
    type: "raster",
    tiles: ["https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-grau/default/current/3857/{z}/{x}/{y}.jpeg"],
    tileSize: 256,
    maxzoom: 19,
    attribution: "Source : Office fédéral de topographie swisstopo",
  });
});

it("draws the national map at 60 % opacity", () => {
  expect(style.layers).toEqual([
    { id: "basemap", type: "raster", source: "basemap", paint: { "raster-opacity": 0.6 } },
  ]);
});
```

- [ ] **Step 4: Lancer les tests**

  Run: `npx vitest run src/map/style.test.ts` — Expected: FAIL, `mapStyle` absent.

- [ ] **Step 5: Écrire le squelette**

  - `basemaps.ts` : URL `https://wmts.geo.admin.ch/1.0.0/${layer}/default/current/3857/{z}/{x}/{y}.jpeg`, tuiles
    de 256 px, `attribution: fr.attribution`.
  - `style.ts` : `version: 8`, source `basemap` = `swisstopoSource("ch.swisstopo.pixelkarte-grau", 19)`, une couche.
  - `setup.ts` : module à effet de bord, importé une fois par `MapView.tsx`.
    `import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url"` puis `setWorkerUrl(workerUrl)`, avec un
    commentaire : sans cela, MapLibre 6 cherche son *worker* à côté du code compilé, où Vite ne le copie pas.
  - `MapView.tsx` : `Map` de `react-map-gl/maplibre`, `initialViewState` depuis `BOUDRY`, `minZoom`, `maxZoom`,
    `attributionControl={{ compact: false }}` (la mention reste dépliée sur téléphone), `NavigationControl` en
    `bottom-right`, style plein écran (`position: absolute; inset: 0`). Le style est construit une fois avec
    `useMemo` : un nouvel objet à chaque rendu ferait recalculer la carte à chaque mouvement de souris.
    Importe `maplibre-gl/dist/maplibre-gl.css`.
  - `index.html` : `lang="fr"`, `<meta name="viewport" content="width=device-width, initial-scale=1" />`,
    `<title>DiverCity</title>`, `<div id="root">`, `<script type="module" src="/src/main.tsx">`.
  - `main.tsx` : `createRoot` sur `#root` (erreur explicite s'il manque), `<StrictMode><MapView /></StrictMode>`,
    importe `./app.css` (`html, body, #root` à 100 % de hauteur, marges nulles, police système).

- [ ] **Step 6: Vérifier**

  Run: `npm run check` — Expected: tout passe.
  Run: `npm run build` — Expected: succès, un fichier `dist/assets/maplibre-gl-worker-*.mjs`.

- [ ] **Step 7: Commit** — `Add the site skeleton with the grey national map over Boudry`

---

### Task 2: Premier test de bout en bout sur trois tailles d'écran

**Files:**
- Modify: `package.json` (`"e2e": "playwright test"`, `@playwright/test@1.65.2` en développement)
- Create: `playwright.config.ts`, `e2e/map.spec.ts`

**Interfaces:**
- Consumes: `MapView`, mention `fr.attribution`.
- Produces: projets Playwright `phone`, `tablet`, `desktop`, réutilisés par les tâches 4, 7 et 8.

- [ ] **Step 1: Configurer Playwright**

  `testDir: "e2e"`, `use: { baseURL: "http://localhost:4173", browserName: "chromium" }`,
  `webServer: { command: "npm run build && npm run preview -- --port 4173 --strictPort",
  url: "http://localhost:4173", reuseExistingServer: true }`. Projets :
  `phone` `{ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }`,
  `tablet` `{ viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }`,
  `desktop` `{ viewport: { width: 1280, height: 800 } }`. Pas de `process.env` : la configuration est la même
  partout.

- [ ] **Step 2: Écrire les tests**

  Dans `e2e/map.spec.ts`, chaque test ouvre `/` :
  - `opens on Boudry at zoom 14` : une réponse 200 pour une URL qui contient
    `ch.swisstopo.pixelkarte-grau/default/current/3857/15/17009/11531.jpeg` (tuile de 256 px qui contient le
    centre ; MapLibre demande le niveau 15 à un zoom 14).
  - `shows the swisstopo credit` : `page.getByText("Source : Office fédéral de topographie swisstopo")` visible.
  - `keeps the credit visible after the map moves` : glisser la carte à la souris depuis le centre de 150 px vers
    la gauche et 100 px vers le haut, puis la mention est toujours visible.
  - `loads without errors` : aucun événement `pageerror`, aucun message de console de type `error`, après
    l'arrivée de la tuile du centre.
  - `contacts no other service than swisstopo` : les hôtes de toutes les requêtes `http` et `https` appartiennent
    à `{ "localhost", "wmts.geo.admin.ch" }` (les adresses `blob:` et `data:` restent dans la page et ne comptent
    pas).

- [ ] **Step 3: Lancer**

  Run: `npm run e2e` — Expected: 15 tests passent (5 × 3 projets).

- [ ] **Step 4: Commit** — `Test the map shell on phone, tablet and desktop sizes`

---

### Task 3: Couleurs de profondeur et ombrage

**Files:**
- Create: `src/map/depth-layers.ts`
- Modify: `src/map/site.ts`, `src/map/setup.ts`, `src/map/style.ts`, `src/map/style.test.ts`

**Interfaces:**
- Produces: `tilesUrl(origin: string, file: "isobaths.pmtiles" | "depth.pmtiles"): string` dans `site.ts`,
  `"https://example.test/tiles/boudry/depth.pmtiles"` pour `("https://example.test", "depth.pmtiles")`.
- Produces: `pmtilesProtocol: Protocol` exporté par `setup.ts`, enregistré par `addProtocol("pmtiles", …tile)`.
  La tâche 6 y ajoute l'archive de profondeur pour partager son en-tête et son cache.
- Produces: `depthSource(origin: string): RasterDEMSourceSpecification` et `DEPTH_LAYERS: LayerSpecification[]`
  dans `depth-layers.ts`.

- [ ] **Step 1: Écrire les tests**

```ts
it("reads depths from the depth file", () => {
  expect(style.sources.depth).toEqual({
    type: "raster-dem",
    url: "pmtiles://https://example.test/tiles/boudry/depth.pmtiles",
    encoding: "mapbox",
    tileSize: 512,
  });
});

it("colours the lake in blues, land and places without depth left clear", () => {
  expect(layerOf(style, "depth-colours")).toEqual({
    id: "depth-colours",
    type: "color-relief",
    source: "depth",
    paint: {
      "color-relief-color": [
        "interpolate", ["linear"], ["elevation"],
        -130, "#0b2545", -60, "#13406b", -40, "#1b5a8c", -30, "#2a73a8", -20, "#3f8fc2",
        -10, "#64afd6", -5, "#8fcbe6", -2, "#b9e2f1", -0.1, "#dff2f9",
        0, "rgba(255, 255, 255, 0)", 1, "rgba(255, 255, 255, 0)",
      ],
    },
  });
});

it("shades the relief of the lake bed", () => {
  expect(layerOf(style, "depth-shading")).toEqual({
    id: "depth-shading", type: "hillshade", source: "depth", paint: { "hillshade-exaggeration": 0.5 },
  });
});

it("stacks the depth layers over the national map", () => {
  expect(style.layers.map((l) => l.id)).toEqual(["basemap", "depth-colours", "depth-shading"]);
});
```

  `layerOf(style, id)` est un petit utilitaire du fichier de test qui retrouve la couche ou échoue. Le test
  « 60 % » de la tâche 1 devient un test sur la seule couche `basemap`.

- [ ] **Step 2: Lancer** — `npx vitest run src/map/style.test.ts` — Expected: FAIL sur les nouveaux tests.

- [ ] **Step 3: Écrire les couches**

  Commentaire dans `depth-layers.ts` : le palier transparent à +1 m est nécessaire, car un dernier palier à 0 m
  donne aux pixels à 0 la couleur la plus profonde (constaté sur la maquette).

- [ ] **Step 4: Vérifier** — `npm run check` et `npm run e2e` passent.

- [ ] **Step 5: Commit** — `Colour and shade the Boudry lake bed by depth`

---

### Task 4: Isobathes et étiquettes

**Files:**
- Create: `src/map/isobath-layers.ts`, `public/fonts/NotoSans-Regular/0-255.pbf`, `public/fonts/OFL.txt`,
  `e2e/tiles.ts`
- Modify: `src/map/style.ts`, `src/map/style.test.ts`, `e2e/map.spec.ts`

**Interfaces:**
- Produces: `isobathSource(origin: string): VectorSourceSpecification`,
  `isobathLayers(lineColor: string): LayerSpecification[]`, `DARK_ISOBATH = "#0b2545"`,
  `LIGHT_ISOBATH = "#ffffff"` dans `isobath-layers.ts` (la couleur claire sert à la tâche 8).
- Produces: `expectBoudryTilesServed(request: APIRequestContext): Promise<void>` dans `e2e/tiles.ts`.

- [ ] **Step 1: Ajouter les glyphes**

  - `curl -o "public/fonts/NotoSans-Regular/0-255.pbf"
    "https://raw.githubusercontent.com/protomaps/basemaps-assets/main/fonts/Noto%20Sans%20Regular/0-255.pbf"` :
    76 044 octets attendus.
  - `curl -o public/fonts/OFL.txt
    "https://raw.githubusercontent.com/protomaps/basemaps-assets/main/fonts/OFL.txt"` : licence des glyphes.

- [ ] **Step 2: Écrire les tests**

```ts
it("draws isobaths from the isobath file", () => {
  expect(style.sources.isobaths).toEqual({
    type: "vector", url: "pmtiles://https://example.test/tiles/boudry/isobaths.pmtiles",
  });
});

it("draws 10 m lines thicker than 5 m lines, and 5 m thicker than 1 m", () => {
  expect(layerOf(style, "isobaths")).toEqual({
    id: "isobaths", type: "line", source: "isobaths", "source-layer": "isobaths",
    paint: {
      "line-color": "#0b2545",
      "line-opacity": 0.8,
      "line-width": ["match", ["get", "rank"], 10, 1.6, 5, 1, 0.5],
    },
  });
});

it("labels the 5 m and 10 m isobaths with their depth", () => {
  expect(layerOf(style, "isobath-labels")).toEqual({
    id: "isobath-labels", type: "symbol", source: "isobaths", "source-layer": "isobaths",
    filter: [">=", ["get", "rank"], 5],
    layout: {
      "symbol-placement": "line",
      "text-field": ["concat", ["to-string", ["get", "depth"]], " m"],
      "text-font": ["NotoSans-Regular"],
      "text-size": 12,
    },
    paint: { "text-color": "#0b2545", "text-halo-color": "#ffffff", "text-halo-width": 1.5 },
  });
});

it("serves label glyphs from the site itself", () => {
  expect(style.glyphs).toBe("https://example.test/fonts/{fontstack}/{range}.pbf");
});
```

  L'ordre attendu des couches devient `["basemap", "depth-colours", "depth-shading", "isobaths",
  "isobath-labels"]`.

- [ ] **Step 3: Lancer** — Expected: FAIL sur les nouveaux tests. **Step 4: Écrire les couches**, puis
  `npm run check` passe.

- [ ] **Step 5: Test de bout en bout**

  - `e2e/tiles.ts` : `request.head` de chacun des deux fichiers ;
    `expect(response.ok(), "public/tiles/boudry/<fichier> is missing: run the pipeline with --out public/tiles/boudry").toBe(true)`.
  - `e2e/map.spec.ts` : `beforeEach` appelle `expectBoudryTilesServed`. Nouveau test
    `draws the Boudry isobaths with their labels` : réponses réussies (200 ou 206) pour
    `/tiles/boudry/isobaths.pmtiles` et `/tiles/boudry/depth.pmtiles`, réponse 200 pour
    `/fonts/NotoSans-Regular/0-255.pbf` (MapLibre ne demande les glyphes que pour placer des étiquettes).
  - Run: `npm run e2e` — Expected: 18 tests passent. Renommer un instant `public/tiles/boudry` : les tests
    échouent avec le message du pipeline ; remettre le dossier.

- [ ] **Step 6: Commit** — `Draw the Boudry isobaths with their depth labels`

---

### Task 5: Décodage de la profondeur et position dans une tuile

**Files:**
- Create: `src/lib/terrain-rgb.ts`, `src/lib/terrain-rgb.test.ts`, `src/lib/web-mercator.ts`,
  `src/lib/web-mercator.test.ts`

**Interfaces:**
- Produces: `heightFromTerrainRgb(red: number, green: number, blue: number): number` (mètres, au dixième) et
  `depthFromHeight(heightM: number): number | null` dans `terrain-rgb.ts`.
- Produces: `interface TilePixel { tileX: number; tileY: number; pixelX: number; pixelY: number }` et
  `tilePixelAt(point: Wgs84, zoom: number, tileSizePx: number): TilePixel` dans `web-mercator.ts`.

- [ ] **Step 1: Écrire les tests**

  Valeurs : pixels lus dans le fichier de Boudry, positions calculées en Python, hors du code testé.

```ts
// terrain-rgb.test.ts
it("decodes the deepest Boudry reference pixel to −121.4 m", () => {
  expect(heightFromTerrainRgb(1, 129, 226)).toBe(-121.4);
});
it("decodes the plateau colour to −3.2 m", () => expect(heightFromTerrainRgb(1, 134, 128)).toBe(-3.2));
it("decodes the no-depth colour to 0 m", () => expect(heightFromTerrainRgb(1, 134, 160)).toBe(0));
it("turns a height below the lake level into a depth", () => expect(depthFromHeight(-121.4)).toBe(121.4));
it("gives no depth at 0 m", () => expect(depthFromHeight(0)).toBeNull());

// web-mercator.test.ts
it("finds the deep Boudry point in its z16 tile", () => {
  expect(tilePixelAt({ lon: 6.879078, lat: 46.947017 }, 16, 512))
    .toEqual({ tileX: 34020, tileY: 23064, pixelX: 152, pixelY: 443 });
});
it("finds the plateau point in its z16 tile", () => {
  expect(tilePixelAt({ lon: 6.872877, lat: 46.952168 }, 16, 512))
    .toEqual({ tileX: 34019, tileY: 23063, pixelX: 86, pixelY: 251 });
});
it("finds the deep point at zoom 12", () => {
  expect(tilePixelAt({ lon: 6.879078, lat: 46.947017 }, 12, 512))
    .toEqual({ tileX: 2126, tileY: 1441, pixelX: 137, pixelY: 283 });
});
it("puts longitude 0 and latitude 0 at the corner of z1 tile (1, 1)", () => {
  expect(tilePixelAt({ lon: 0, lat: 0 }, 1, 512)).toEqual({ tileX: 1, tileY: 1, pixelX: 0, pixelY: 0 });
});
```

- [ ] **Step 2: Lancer** — Expected: FAIL. **Step 3: Écrire les fonctions.** `heightFromTerrainRgb` arrondit au
  dixième (`Math.round(h * 10) / 10`) pour que −121.4 se compare exactement. `tilePixelAt` suit la projection
  Web Mercator : `x = (lon + 180) / 360 × 2^zoom`, `y = (1 − asinh(tan(lat)) / π) / 2 × 2^zoom`, tuile =
  partie entière, pixel = `floor(partie fractionnaire × tileSizePx)`.

- [ ] **Step 4: Vérifier** — `npm run check` passe. **Step 5: Commit** — `Decode terrain-RGB depths and locate points in web tiles`

---

### Task 6: Lecteur de profondeur

**Files:**
- Create: `src/map/depth-reader.ts`, `src/map/depth-reader.test.ts`, `src/map/pointer-reading.ts`,
  `src/map/pointer-reading.test.ts`, `src/map/tile-image.ts`, `src/map/boudry-depth.ts`

**Interfaces:**
- Consumes: `heightFromTerrainRgb`, `depthFromHeight`, `tilePixelAt`, `tilesUrl`, `pmtilesProtocol`.
- Produces: `type TileImage = Pick<ImageData, "data" | "width">`,
  `type TileLoader = (zoom: number, x: number, y: number) => Promise<TileImage | null>`,
  `createDepthReader(loadTile: TileLoader): (point: Wgs84) => Promise<number | null>` dans `depth-reader.ts`.
- Produces: `interface Reading { point: Wgs84; depthM: number | null; fromTap: boolean }` et
  `createPointerReading(readDepth: (point: Wgs84) => Promise<number | null>, show: (reading: Reading) => void):
  (point: Wgs84, fromTap: boolean) => void` dans `pointer-reading.ts`.
- Produces: `loadTileImage(archive: PMTiles, zoom: number, x: number, y: number): Promise<TileImage | null>` dans
  `tile-image.ts` ; `readBoudryDepth: (point: Wgs84) => Promise<number | null>` dans `boudry-depth.ts`.

- [ ] **Step 1: Écrire les tests du lecteur**

  Image factice de 512 × 512 remplie de la couleur « sans profondeur » (1, 134, 160), avec le pixel (152, 443)
  à (1, 129, 226). `DEEP = { lon: 6.879078, lat: 46.947017 }`.

```ts
it("reads the depth of the z16 pixel under the point", async () => {
  const loadTile = vi.fn(async () => deepTile);
  expect(await createDepthReader(loadTile)(DEEP)).toBe(121.4);
  expect(loadTile).toHaveBeenCalledWith(16, 34020, 23064);
});
it("gives no depth where the pixel holds 0 m", async () => {
  // same z16 tile (34020, 23064), pixel (98, 377)
  expect(await createDepthReader(async () => deepTile)({ lon: 6.8785, lat: 46.9475 })).toBeNull();
});
it("gives no depth outside the tiles of the file", async () => {
  expect(await createDepthReader(async () => null)(DEEP)).toBeNull();
});
it("gives no depth when the tile cannot be loaded", async () => {
  expect(await createDepthReader(async () => { throw new Error("404"); })(DEEP)).toBeNull();
});
it("loads each tile once", async () => {
  const loadTile = vi.fn(async () => deepTile);
  const read = createDepthReader(loadTile);
  await Promise.all([read(DEEP), read(DEEP)]);
  expect(loadTile).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: Écrire les tests de la lecture au pointeur**

```ts
const FIRST = { lon: 6.87, lat: 46.95 };
const SECOND = { lon: 6.88, lat: 46.94 };

// Promise.withResolvers needs the ES2024 library; the project targets ES2022.
function deferred() {
  let resolve: (depthM: number | null) => void = () => {};
  const promise = new Promise<number | null>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
}

it("shows the newest reading even when an older one finishes last", async () => {
  const first = deferred();
  const second = deferred();
  const show = vi.fn();
  const readAt = createPointerReading((point) => (point === FIRST ? first.promise : second.promise), show);
  readAt(FIRST, false);
  readAt(SECOND, false);
  second.resolve(5);
  first.resolve(7);
  await Promise.all([first.promise, second.promise]);
  await Promise.resolve();
  expect(show.mock.calls).toEqual([[{ point: SECOND, depthM: 5, fromTap: false }]]);
});

it("marks readings that come from a tap", async () => {
  const show = vi.fn();
  createPointerReading(async () => 3.2, show)(FIRST, true);
  await vi.waitFor(() => expect(show).toHaveBeenCalledWith({ point: FIRST, depthM: 3.2, fromTap: true }));
});
```

- [ ] **Step 3: Lancer** — Expected: FAIL. **Step 4: Écrire le code**

  - `createDepthReader` : `tilePixelAt(point, 16, 512)`, un cache de promesses par clé `"z/x/y"` (deux lectures
    simultanées partagent un chargement), échec du chargement mis en cache comme tuile absente : une tuile
    illisible reste sans profondeur jusqu'au rechargement de la page, sans nouvelle requête à chaque mouvement.
    Index du pixel : `(pixelY × width + pixelX) × 4`. Ne rejette jamais.
  - `createPointerReading` : compteur de lectures ; un résultat n'est montré que s'il vient de la dernière lecture
    demandée.
  - `loadTileImage` : `archive.getZxy` ; tuile absente → `null` ; sinon
    `createImageBitmap(new Blob([data]), { premultiplyAlpha: "none", colorSpaceConversion: "none" })`, dessin sur un
    `OffscreenCanvas` de la taille de l'image, contexte `getContext("2d", { willReadFrequently: true })`,
    `getImageData` de toute l'image. Commentaire : sans ces deux options, le navigateur peut modifier les couleurs
    et donc les profondeurs.
  - `boudry-depth.ts` : une archive `new PMTiles(tilesUrl(window.location.origin, "depth.pmtiles"))`, ajoutée à
    `pmtilesProtocol` ; `readBoudryDepth = createDepthReader((z, x, y) => loadTileImage(archive, z, x, y))`.

- [ ] **Step 5: Vérifier** — `npm run check` et `npm run e2e` passent.

- [ ] **Step 6: Commit** — `Read depths from the Boudry depth tiles`

---

### Task 7: Cadre de lecture, coordonnées et repère tactile

**Files:**
- Create: `src/lib/format.ts`, `src/lib/format.test.ts`, `src/map/DepthReadout.tsx`, `e2e/pointer.ts`,
  `e2e/depth.spec.ts`
- Create: `src/map/map.css`
- Modify: `src/map/MapView.tsx`, `src/i18n/fr.ts`

**Interfaces:**
- Consumes: `Reading`, `createPointerReading`, `readBoudryDepth`, `wgs84ToLv95`, `lv95ToWgs84`, `BOUDRY`.
- Produces: `formatDepthM(depthM: number): string` et `formatLv95(point: Lv95): string` dans `format.ts`.
- Produces: `fr.readout = { label: "Lecture de la profondeur", depth: "Profondeur", coordinates: "LV95",
  noDepth: "—", hint: "Survolez ou touchez la carte pour lire la profondeur." }`.
- Produces: `screenPosition(point: Lv95, viewport: { width: number; height: number }): { x: number; y: number }` et
  `pointAt(page: Page, point: Lv95): Promise<void>` dans `e2e/pointer.ts`.

- [ ] **Step 1: Tests de mise en forme**

```ts
it("writes depths to the decimetre with a decimal comma", () => {
  expect(formatDepthM(121.4)).toBe("121,4 m");
  expect(formatDepthM(3)).toBe("3,0 m");
});
it("writes LV95 coordinates to the metre with Swiss grouping", () => {
  expect(formatLv95({ e: 2557400.4, n: 1199699.6 })).toBe("2'557'400, 1'199'700");
});
```

  `Intl.NumberFormat("fr-CH")` : apostrophe droite comme séparateur de milliers dans Node 26, virgule décimale.

- [ ] **Step 2: Lancer** — Expected: FAIL. **Step 3: Écrire `format.ts`**, puis le test passe.

- [ ] **Step 4: Écrire l'affichage**

  - `DepthReadout({ reading }: { reading: Reading | null })` : `<section aria-label={fr.readout.label}>`, en bas à
    gauche, au-dessus de la mention. Sans lecture : `fr.readout.hint`. Sinon deux lignes :
    `Profondeur 121,4 m` (ou `Profondeur —`) et `LV95 2'557'400, 1'199'700`.
  - `MapView` : état `reading`, `createPointerReading(readBoudryDepth, setReading)` créé une fois ;
    `onMouseMove` → lecture avec `fromTap: false` ; `onClick` → `fromTap: true`. Si `reading.fromTap`, un `Marker`
    au point, contenu `<span className="tap-marker" />` : rond de 14 px, bord blanc de 2 px, centre `#0b2545`.

- [ ] **Step 5: Tests de bout en bout**

  - `screenPosition` : `lv95ToWgs84`, puis Web Mercator autour de `BOUDRY.center` à `BOUDRY.zoom`, monde de
    `512 × 2^zoom` px, origine au centre de la fenêtre.
  - `pointAt` : `test.info().project.use.hasTouch` → `page.touchscreen.tap`, sinon `page.mouse.move`.
  - `e2e/depth.spec.ts`, après `expectBoudryTilesServed` et l'ouverture de `/`, le cadre étant
    `page.getByRole("region", { name: "Lecture de la profondeur" })` :
    - `reads 121,4 m at the deep reference point` (2 557 400, 1 199 700) : contient `121,4 m`.
    - `reads 3,2 m on the plateau` (2 556 932, 1 200 276) : contient `3,2 m`.
    - `shows no depth on land` (2 556 800, 1 200 400) : contient `Profondeur —`.
    - `shows no depth north of the surveyed area` (2 557 200, 1 201 400) : contient `Profondeur —`.
    - `shows the LV95 coordinates of the point` : au point profond, les deux nombres après `LV95`, chiffres seuls,
      à 3 m près de 2 557 400 et 1 199 700.
    - `marks the tapped point` : projets tactiles seulement (`test.skip` sinon), un `.maplibregl-marker` visible
      après le toucher.
    - `shows no depth when the depth file is missing` : `page.route("**/tiles/boudry/depth.pmtiles", …)` répond
      404 avant l'ouverture ; au point profond, `Profondeur —` ; aucun `pageerror`.
  - Run: `npm run e2e` — Expected: tout passe sur les trois projets.

- [ ] **Step 6: Vérifier** — `npm run check` passe.

- [ ] **Step 7: Commit** — `Show the depth and LV95 coordinates under the pointer`

---

### Task 8: Choix de la vue

**Files:**
- Create: `src/map/ViewSwitcher.tsx`, `e2e/views.spec.ts`
- Modify: `src/map/style.ts`, `src/map/style.test.ts`, `src/map/MapView.tsx`, `src/map/map.css`, `src/i18n/fr.ts`

**Interfaces:**
- Produces: `type MapViewName = "bathymetry" | "aerial" | "national"`,
  `MAP_VIEWS: readonly MapViewName[] = ["bathymetry", "aerial", "national"]` et la nouvelle signature
  `mapStyle(view: MapViewName, origin: string): StyleSpecification` dans `style.ts`.
- Produces: `ViewSwitcher({ view, onChange }: { view: MapViewName; onChange: (view: MapViewName) => void })`.
- Produces: `fr.views = { legend: "Vue", bathymetry: "Bathymétrie", aerial: "Photo aérienne",
  national: "Carte nationale" }`.

- [ ] **Step 1: Écrire les tests du style**

  Les tests existants appellent `mapStyle("bathymetry", "https://example.test")`. Nouveaux tests :

```ts
it("shows SWISSIMAGE under white isobaths in the aerial view", () => {
  const aerial = mapStyle("aerial", ORIGIN);
  expect(aerial.sources.basemap).toMatchObject({
    tiles: ["https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg"],
    maxzoom: 20,
  });
  expect(aerial.layers.map((l) => l.id)).toEqual(["basemap", "isobaths", "isobath-labels"]);
  expect(layerOf(aerial, "isobaths")).toMatchObject({ paint: { "line-color": "#ffffff" } });
});

it("shows the colour national map under dark isobaths in the national view", () => {
  const national = mapStyle("national", ORIGIN);
  expect(national.sources.basemap).toMatchObject({
    tiles: ["https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg"],
    maxzoom: 19,
  });
  expect(layerOf(national, "basemap")).toEqual({ id: "basemap", type: "raster", source: "basemap" });
  expect(layerOf(national, "isobaths")).toMatchObject({ paint: { "line-color": "#0b2545" } });
});

it.each(MAP_VIEWS)("credits swisstopo and keeps the labelled isobaths in the %s view", (view) => {
  const style = mapStyle(view, ORIGIN);
  expect(style.sources.basemap).toMatchObject({ attribution: "Source : Office fédéral de topographie swisstopo" });
  expect(style.layers.map((l) => l.id)).toEqual(expect.arrayContaining(["isobaths", "isobath-labels"]));
});
```

- [ ] **Step 2: Lancer** — Expected: FAIL. **Step 3: Écrire le style des trois vues** : seule la vue bathymétrie
  garde la source `depth`, ses couches et l'opacité 0,6 ; la source du fond garde l'identifiant `basemap` dans les
  trois vues.

- [ ] **Step 4: Écrire le sélecteur**

  - `ViewSwitcher` : `<fieldset>` dont la `<legend>` est masquée visuellement mais lue par les lecteurs d'écran,
    une `<label>` par vue contenant un `<input type="radio" name="view">`. Une seule ligne en haut à gauche ; sur
    un écran de moins de 600 px, toute la largeur. Chaque `<label>` fait au moins 44 px de haut. Focus clavier
    visible.
  - `MapView` : état `view` (défaut `"bathymetry"`), style `useMemo(() => mapStyle(view, origin), [view])`.

- [ ] **Step 5: Tests de bout en bout**

  `e2e/views.spec.ts`, chaque test ouvre `/` :
  - `opens on the bathymetry view` : radio « Bathymétrie » cochée.
  - `switches to the aerial photo` : clic sur le texte « Photo aérienne », radio cochée, une réponse 200 d'une URL
    qui contient `ch.swisstopo.swissimage`.
  - `switches to the national map` : idem avec « Carte nationale » et `ch.swisstopo.pixelkarte-farbe`.
  - `offers view buttons at least 44 px tall` : hauteur de la boîte de chaque texte de vue ≥ 44.
  - Run: `npm run e2e` — Expected: tout passe, y compris les tests des tâches 2, 4 et 7.

- [ ] **Step 6: Vérifier** — `npm run check` passe. **Step 7: Commit** — `Let divers choose between bathymetry, aerial photo and national map`

---

### Task 9: Documentation

**Files:**
- Modify: `docs/architecture.md`, `README.md`, `pipeline/README.md`

- [ ] **Step 1: Architecture**

  - Étape 2, résultat vérifiable : « Carte qui fonctionne en local, sans épingles ».
  - Étape 7, contenu : ajouter en tête « Mise en ligne sur divercity.me » ; résultat vérifiable : « Site en ligne,
    déploiement sur fusion, test vert sur téléphone, tablette et ordinateur ».
  - Tableau du front, ligne Traductions : « Fichier de textes français au MVP, `react-i18next` avec la deuxième
    langue ».

- [ ] **Step 2: README**

  Section « Voir la carte en local » : `npm install` ; tuiles dans `public/tiles/boudry/` (pipeline avec
  `--out public/tiles/boudry`, ou déplacement des fichiers de `data/boudry/`) ; `npm run dev` puis l'adresse
  affichée ; `npx playwright install chromium` une fois, puis `npm run e2e`. Section des sources : glyphes
  Noto Sans, licence SIL Open Font License 1.1, `public/fonts/OFL.txt`.

- [ ] **Step 3: README du pipeline** — commande d'exemple et fichiers produits avec `public/tiles/boudry`.

- [ ] **Step 4: Vérifier** — `npm run check` passe. **Step 5: Commit** — `Document running the map locally`

---

## Après la tâche 9, fait par le contrôleur

- Relecture finale de toute l'étape, une seule vague de corrections.
- Captures des trois vues sur téléphone et ordinateur, montrées au propriétaire.
- Demandes de fusion ouvertes dans l'ordre du tableau, fusionnées une fois la CI et la relecture finale vertes.
