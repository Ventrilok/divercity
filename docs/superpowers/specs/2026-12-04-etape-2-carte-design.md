# Étape 2, carte : conception

Date : 4 décembre 2026. Mandat du propriétaire : réalisation autonome, plan envoyé sans attendre de validation,
choix visuels faits par Claude et corrigés ensuite par le propriétaire.

## Intention

Afficher la carte de Boudry dans un navigateur, sur l'ordinateur du propriétaire. Un plongeur y voit les isobathes
étiquetées et lit la profondeur et les coordonnées du point qu'il survole ou qu'il touche. Il choisit le fond :
bathymétrie, photo aérienne ou carte nationale. C'est la première version du site, sans épingles ni comptes.

## Objectifs

- Carte plein écran centrée sur Boudry, utilisable sur téléphone, tablette et ordinateur.
- Trois vues : bathymétrie (par défaut), photo aérienne, carte nationale. Les isobathes restent dans les trois.
- Profondeur et coordonnées LV95 sous la souris ; sur écran tactile, au point touché, marqué d'un repère.
- Mention « Source : Office fédéral de topographie swisstopo » toujours visible.
- Un test Playwright du résultat sur trois tailles d'écran, lancé en local.

## Hors périmètre

- Épingles, comptes, Supabase : étapes 3 et 4. Lien direct, distance et cap, position GPS : étape 5.
- Mise en ligne sur divercity.me et tests de bout en bout en CI : étape 7 (décision du propriétaire du 4 décembre).
- Interface multilingue : juste après le MVP. Au MVP, un seul fichier de textes français.
- Carte hors ligne, profil de profondeur, autres sites.

## À éviter absolument

- Afficher 0 m sur la terre, dans un trou de données ou hors de l'emprise : la profondeur y est absente.
- Afficher une profondeur différente de celle du fichier : la lecture du site est celle de la réception de
  l'étape 1 (pixel z16 qui contient le point).
- Une mention swisstopo repliée ou masquée, y compris sur téléphone après un déplacement de la carte.
- Faire appel à un service tiers autre que swisstopo : les glyphes des étiquettes sont servis avec le site.
- Un texte français écrit dans un composant au lieu de `src/i18n/`.

## Maquette jetable, mesurée le 4 décembre 2026

Une maquette hors du dépôt a chargé les deux fichiers de Boudry avec les bibliothèques prévues : Vite 8.4,
React 19.3, maplibre-gl 6.21, react-map-gl 8.1, pmtiles 4.5, Playwright 1.65 (Chromium sans écran, macOS).

- Lecture au pixel z16 : 121,4 m au point profond (2 557 400, 1 199 700), 3,2 m sur le plateau
  (2 556 932, 1 200 276), aucune profondeur sur la terre (2 556 800, 1 200 400). Mêmes valeurs qu'à la réception
  de l'étape 1, au toucher comme à la souris.
- Une fois le site compilé, MapLibre 6 ne trouve pas son *worker* (le script qui décode les tuiles en tâche de
  fond) : il faut lui donner l'adresse du fichier `maplibre-gl-worker.mjs`, importé par Vite avec `?url`.
- Couleurs de profondeur (`color-relief`) : un palier à 0 m placé en dernier donne aux pixels à 0 la couleur la
  plus profonde. Il faut un palier transparent au-dessus de 0 (à +1 m).
- Les étiquettes n'emploient que des chiffres, l'espace et « m » : la plage de glyphes 0-255 de Noto Sans Regular
  (76 Ko, licence SIL OFL 1.1) suffit. swisstopo ne sert que des glyphes Frutiger, police sous licence commerciale.
- Le JSX se compile sans le module React de Vite, avec `"jsx": "react-jsx"`. Seul manque le rechargement à chaud
  des composants : la page se recharge entière, ce qui suffit.
- Fonds swisstopo en tuiles de 256 px : cartes nationales jusqu'au niveau 19, SWISSIMAGE jusqu'au niveau 20.

## Approches considérées

| Question | Retenue | Écartées |
| --- | --- | --- |
| Lire la profondeur | Le site lit lui-même la tuile z16 de `depth.pmtiles` et décode le pixel | Relief 3D de MapLibre (`queryTerrainElevation`) : déforme la carte ; serveur : il n'y en a pas |
| Décrire la carte | Une fonction pure construit le style complet pour une vue ; la carte applique les différences | Composants `Source` et `Layer` : non testables sans navigateur |
| Glyphes des étiquettes | Noto Sans servi avec le site | Glyphes Frutiger de swisstopo : licence ; serveur de démonstration MapLibre : tiers non prévu pour un site public |
| Où le site trouve les tuiles | `public/tiles/<site>/`, ignoré par Git, servi tel quel par Vite | Module Vite qui sert `data/` : code en plus et lectures partielles à gérer ; `publicDir: data` : copierait les données brutes dans le site compilé |
| Textes | Un fichier `src/i18n/fr.ts` typé | react-i18next dès maintenant : inutile avant la deuxième langue |

## Interface

Ordinateur et tablette :

```
┌──────────────────────────────────────────────────────────────┐
│ ( Bathymétrie | Photo aérienne | Carte nationale )           │
│                                                              │
│                          carte                               │
│                                                          [+] │
│ ┌──────────────────────────────┐                         [−] │
│ │ Profondeur  12,3 m           │                         [⌖] │
│ │ LV95  2'557'400, 1'199'700   │                             │
│ └──────────────────────────────┘                             │
│        Source : Office fédéral de topographie swisstopo | MapLibre │
└──────────────────────────────────────────────────────────────┘
```

Téléphone : même disposition, le choix de la vue sur une seule ligne de toute la largeur en haut, cibles d'au
moins 44 px.

- Avant toute lecture, le cadre affiche « Survolez ou touchez la carte pour lire la profondeur. »
- Sans profondeur : « Profondeur — ». Les coordonnées restent affichées.
- Profondeur au dixième, virgule décimale. Coordonnées LV95 au mètre, séparateur suisse (`fr-CH`).
- Souris : le cadre suit le curseur. Toucher ou clic : le cadre lit le point et un repère rond le marque ; le
  repère disparaît au mouvement suivant de la souris.
- Vue initiale : centre de l'emprise de Boudry (2 557 000, 1 200 300, soit 6,873768° E, 46,952388° N), zoom 14
  sur toutes les tailles d'écran. Zoom de 10 à 18.

## Vues

| Vue | Fond | Par-dessus |
| --- | --- | --- |
| Bathymétrie | Carte nationale grise, opacité 0,6 | Couleurs de profondeur, ombrage, isobathes foncées |
| Photo aérienne | SWISSIMAGE | Isobathes blanches |
| Carte nationale | Carte nationale en couleurs | Isobathes foncées |

- Fonds : `https://wmts.geo.admin.ch/1.0.0/<couche>/default/current/3857/{z}/{x}/{y}.jpeg`, tuiles de 256 px,
  couches `ch.swisstopo.pixelkarte-grau` et `ch.swisstopo.pixelkarte-farbe` (niveau 19 au plus),
  `ch.swisstopo.swissimage` (niveau 20 au plus). Chaque source porte la mention swisstopo.
- Couleurs de profondeur : nuances de bleu, plus d'écart entre 0 et 40 m (plongée loisir) qu'au-delà. Paliers :
  −0,1 m `#dff2f9`, −2 m `#b9e2f1`, −5 m `#8fcbe6`, −10 m `#64afd6`, −20 m `#3f8fc2`, −30 m `#2a73a8`,
  −40 m `#1b5a8c`, −60 m `#13406b`, −130 m `#0b2545` ; 0 m et +1 m transparents.
- Ombrage : couche `hillshade` sur la même source, exagération 0,5.
- Isobathes : couleur `#0b2545` (blanc sur la photo), opacité 0,8, épaisseur 1,6 px (10 m), 1 px (5 m), 0,5 px
  (1 m). Étiquettes « 25 m » le long des courbes de 5 et 10 m, Noto Sans Regular 12 px, texte `#0b2545`, halo
  blanc de 1,5 px.

## Contrat de lecture des fichiers

- Adresses : `/tiles/boudry/isobaths.pmtiles` et `/tiles/boudry/depth.pmtiles`, lues par le protocole `pmtiles://`.
- `depth.pmtiles` : source `raster-dem`, codage `mapbox`, tuiles de 512 px.
- Profondeur d'un point : tuile z16 qui le contient, pixel `floor(fraction × 512)` en x et en y,
  `h = −10000 + (R × 65536 + G × 256 + B) × 0,1` arrondi au dixième. Profondeur `−h` si `h < 0`, sinon absente.
  Tuile absente ou fichier illisible : profondeur absente.
- Les tuiles z16 décodées restent en mémoire : 1 Mo chacune, une vingtaine pour Boudry.
- Une lecture plus ancienne qui arrive après une plus récente est ignorée.

## Tests

- Vitest : décodage terrain-RGB, position d'un point dans une tuile, mise en forme de la profondeur et des
  coordonnées, style de chaque vue, abandon des lectures dépassées. Valeurs de référence calculées hors du code
  testé (Python pour les positions, pipeline pour les couleurs).
- Playwright, en local, sur trois tailles : téléphone 390 × 844 tactile, tablette 820 × 1180 tactile,
  ordinateur 1280 × 800. Chromium seul. Le test compile le site et le sert comme il sera servi en ligne.
- Le test place le pointeur sur un point LV95 connu par le calcul Web Mercator à partir de la vue initiale.
- Les tests de bout en bout exigent `public/tiles/boudry/` : sans ces fichiers, ils échouent avec un message qui
  dit de lancer le pipeline.

## Réception

Sur les trois tailles d'écran :

- La carte s'ouvre sur Boudry, mention swisstopo visible, aussi après un déplacement de la carte.
- Fond profond (2 557 400, 1 199 700) : « 121,4 m ». Plateau (2 556 932, 1 200 276) : « 3,2 m ».
  Terre (2 556 800, 1 200 400) et hors emprise : « — ». Coordonnées affichées à 3 m près.
- Les trois vues se choisissent ; chacune charge son fond swisstopo.
- Captures des trois vues sur téléphone et ordinateur, montrées au propriétaire.

## Découpage

| Demande de fusion | Contenu |
| --- | --- |
| Conception et plan | ce document et le plan |
| 2a, squelette | outillage, page, carte grise sur Boudry, mention swisstopo, premier test Playwright |
| 2b, isobathes | couleurs de profondeur, ombrage, isobathes et étiquettes, glyphes |
| 2c, lecture | décodage terrain-RGB, position dans une tuile, lecteur de profondeur |
| 2d, affichage | cadre de lecture, coordonnées, repère tactile, tests de bout en bout des lectures |
| 2e, vues | photo aérienne, carte nationale, choix de la vue, documentation |

Le fichier `package-lock.json`, généré, et le fichier binaire de glyphes ne comptent pas dans les 400 lignes.

## Dépendances

Toutes prévues par l'architecture : `react`, `react-dom`, `maplibre-gl`, `react-map-gl`, `pmtiles` ; en
développement `vite`, `@types/react`, `@types/react-dom`, `@playwright/test`. Aucune autre : ni module React de
Vite, ni react-i18next, ni bibliothèque de test de composants.

## Décisions

- Les tuiles du site vont dans `public/tiles/boudry/`. Le pipeline y écrit avec `--out public/tiles/boudry`.
  Les fichiers actuels de `data/boudry/` s'y déplacent tels quels.
- Le contrôle de frontière d'ESLint passe aux motifs : `react-map-gl/maplibre` et
  `maplibre-gl/dist/maplibre-gl.css` doivent eux aussi rester dans `src/map/`.
- Le test Playwright ne tourne pas en CI : les fichiers `.pmtiles` n'y existent pas. Étape 7.
- `vite build` copie `public/tiles/` dans le site compilé en local. Le déploiement de l'étape 7 devra éviter
  d'effacer sur le serveur les tuiles qu'il n'a pas.

## Laissé au développeur

- Le découpage en composants et le CSS, dans les limites de taille du projet.
- Le texte exact des noms de tests.

## Points ouverts, hors de cette étape

- Texte de « Profondeur — » : à confirmer par le propriétaire sur les captures.
- Étiquettes des isobathes de 1 m aux zooms 16 à 18 : absentes pour l'instant.
- Le trait de l'isobathe se voit dans l'espace entre le nombre et « m » de l'étiquette.
