# Pipeline de données

Prépare les données cartographiques d'un site à partir de swissBATHY3D (swisstopo).
Il tourne sur un poste de travail, à la demande. Le site ne l'appelle jamais.

## État

Le pipeline lit les tuiles, les assemble, lisse le relief (1 m) et produit `isobaths.pmtiles` : les isobathes
tous les mètres, avec les attributs `depth` (m) et `rank` (1, 5 ou 10), en WGS84, zooms 12 à 16.
Reste à faire (étape 1 du plan, `docs/architecture.md`) : les tuiles terrain-RGB de la profondeur.

## Données

- Source : [swissBATHY3D](https://www.swisstopo.admin.ch/en/height-model-swissbathy3d), tuiles de 1 km² au format
  ESRI ASCII, cellules de 1 m, altitudes en mètres.
- Les tuiles ne font pas toutes 1000 sur 1000 cellules : certaines, en bord de lac, sont tronquées.
- Les fichiers bruts et les sorties vont dans `data/`, ignoré par Git.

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
  --bounds 2556400 1199300 2557600 1201300 --lake-level 429.3 --out data/boudry
```

- `--bounds` : ouest, sud, est, nord, en mètres LV95 entiers.
- `--lake-level` : niveau du lac en mètres, dans le système d'altitude des tuiles (LN02).
- Fichier produit : `data/boudry/isobaths.pmtiles` (couche `isobaths`). Il est remplacé à chaque lancement.
- Pour le contrôler : ouvrir le fichier sur https://pmtiles.io.

## Tests

```bash
.venv/bin/pytest pipeline
```
