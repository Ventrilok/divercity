---
paths:
  - "src/map/**"
  - "src/lib/**"
---

# Map and geographic calculations

- `src/map/` is the only folder that imports `maplibre-gl`, `react-map-gl` and `pmtiles`.
- The map works in WGS84 (longitude, latitude). LV95 coordinates are used for display and export,
  via `src/lib/coords.ts`.
- Coordinate order: `[lon, lat]` for MapLibre and GeoJSON, `{ e, n }` for LV95. Never mix the two
  in the same variable.
- Units in names: metres (`depthM`, `distanceM`), degrees (`bearingDeg`).
- Depth comes from the terrain-RGB tiles. Outside the water or outside the coverage area, the value is `null`, never `0`.
- The displayed bearing is magnetic: true bearing corrected for the local declination.
- Distance is given both flat and along the bottom.
- On a touch screen, depth is shown at the touched point. A long press or a right click opens a menu:
  add, measure, share; on a pin: edit, delete, measure, share.
- The credit « Source : Office fédéral de topographie swisstopo » always stays visible.
- The functions in `src/lib/` are pure and tested with known reference values.
