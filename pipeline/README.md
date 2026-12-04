# Pipeline de données

Prépare les données cartographiques d'un site à partir de swissBATHY3D (swisstopo).
Il tourne sur un poste de travail, à la demande. Le site ne l'appelle jamais.

## État

`swissbathy.py` sait lire les tuiles, les assembler sur une emprise et convertir l'altitude en profondeur.
La suite est l'objet de l'étape 1 du plan (`docs/architecture.md`) :

1. Extraire les isobathes tous les mètres, avec les attributs `depth` et `rank` (1, 5 ou 10 m).
2. Reprojeter de LV95 (EPSG:2056) vers WGS84.
3. Générer les tuiles vectorielles des isobathes en PMTiles (tippecanoe).
4. Générer les tuiles terrain-RGB de la profondeur en PMTiles.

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

```bash
python3 -m venv .venv
.venv/bin/pip install -r pipeline/requirements.txt
brew install tippecanoe
```

## Tests

```bash
.venv/bin/pytest pipeline
```
