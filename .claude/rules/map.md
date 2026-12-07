---
paths:
  - "src/map/**"
  - "src/lib/**"
---

# Carte et calculs géographiques

- `src/map/` est le seul dossier qui importe `maplibre-gl`, `react-map-gl` et `pmtiles`.
- La carte travaille en WGS84 (longitude, latitude). Les coordonnées LV95 servent à l'affichage et à l'export,
  via `src/lib/coords.ts`.
- Ordre des coordonnées : `[lon, lat]` pour MapLibre et GeoJSON, `{ e, n }` pour LV95. Ne mélange jamais les deux
  dans une même variable.
- Unités dans les noms : mètres (`depthM`, `distanceM`), degrés (`bearingDeg`).
- La profondeur vient des tuiles terrain-RGB. Hors de l'eau ou hors emprise, la valeur est `null`, jamais `0`.
- Le cap affiché est magnétique : cap géographique corrigé de la déclinaison locale.
- La distance est donnée à plat et le long du fond.
- Sur écran tactile, la profondeur s'affiche au point touché. Un appui long ou un clic droit ouvre un menu :
  ajouter, mesurer, partager ; sur une épingle : modifier, supprimer, mesurer, partager.
- La mention « Source : Office fédéral de topographie swisstopo » reste toujours visible.
- Les fonctions de `src/lib/` sont pures et testées avec des valeurs de référence connues.
