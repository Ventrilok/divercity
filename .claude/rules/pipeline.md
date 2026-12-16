---
paths:
  - "pipeline/**"
---

# Data pipeline

- The pipeline runs on the owner's machine, on demand. The site never launches it.
- Input: swissBATHY3D tiles in ESRI ASCII format, in LV95 (EPSG:2056), elevation in metres.
- Output: two PMTiles files per site, the isobaths as vector data and the depth as terrain-RGB.
- Raw data (`data/`) and the site tiles (`public/tiles/<site>/`) stay out of Git (ignored folders).
- Depth is the lake's reference level minus the elevation. The level is a parameter, one per lake.
- Not all tiles are 1000 by 1000 cells: always read the header.
- The pipeline takes a lake and an extent as parameters. Nothing is hard-coded for Boudry.
- Each function is tested on a small synthetic tile, without depending on the real data.
