# Pipeline de données

Prépare les données cartographiques d'un site à partir de swissBATHY3D (swisstopo).
Il tourne sur un poste de travail, à la demande. Le site ne l'appelle jamais.

## État

Étape 1 du plan (`docs/architecture.md`) terminée. Le pipeline lit les tuiles, les assemble et produit deux
fichiers, zooms 12 à 16 :

- `isobaths.pmtiles` : les isobathes tous les mètres (relief lissé à 1 m), avec les attributs `depth` (m) et
  `rank` (1, 5 ou 10), en WGS84.
- `depth.pmtiles` : la profondeur brute (non lissée), interpolée entre les cellules, en tuiles PNG de 512 px.

## Données

- Source : [swissBATHY3D](https://www.swisstopo.admin.ch/en/height-model-swissbathy3d), tuiles de 1 km² au format
  ESRI ASCII, cellules de 1 m, altitudes en mètres.
- Les tuiles ne font pas toutes 1000 sur 1000 cellules : certaines, en bord de lac, sont tronquées.
- Les fichiers bruts vont dans `data/` et les tuiles du site dans `public/tiles/<site>/` (option `--out`), tous deux ignorés par Git.

## Paramètres du premier site

| Paramètre | Valeur |
| --- | --- |
| Site | Boudry plage, lac de Neuchâtel |
| Emprise LV95 | E 2 556 400 à 2 557 600, N 1 199 300 à 1 201 300 |
| Niveau de référence du lac | 429.3 m, valeur provisoire à confirmer chez swisstopo |

## Installation

Python 3.12 ou plus récent est nécessaire : le `python3` d'un macOS neuf est plus ancien et `pip install` échoue sur
la version figée de numpy.

```bash
python3 -m venv .venv
.venv/bin/pip install -r pipeline/requirements.txt
brew install tippecanoe
```

## Utilisation

Depuis la racine du dépôt, pour Boudry :

```bash
.venv/bin/python pipeline/build_site.py --tiles data/lac-neuchatel \
  --bounds 2556400 1199300 2557600 1201300 --lake-level 429.3 --out public/tiles/boudry
```

- `--bounds` : ouest, sud, est, nord, en mètres LV95 entiers.
- `--lake-level` : niveau du lac en mètres, dans le système d'altitude des tuiles (LN02).
- Fichiers produits : `public/tiles/boudry/isobaths.pmtiles` (couche `isobaths`) et `public/tiles/boudry/depth.pmtiles`. Ils
  sont remplacés à chaque lancement et servis par le site en local ; Git les ignore.
- Pour les contrôler : ouvrir les fichiers sur https://pmtiles.io.

### Lire la profondeur

Chaque pixel de `depth.pmtiles` code une hauteur par rapport au niveau du lac (terrain-RGB de Mapbox) :
`h = -10000 + (R × 65536 + G × 256 + B) × 0.1`, en mètres. Sous l'eau `h` est négatif et la profondeur vaut `-h`.
Une hauteur de 0 signifie « pas de profondeur » : terre, hors emprise ou donnée manquante.

## Tests

```bash
.venv/bin/pytest pipeline
```
