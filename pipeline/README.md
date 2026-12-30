# Data pipeline

Builds the map data of a lake from swissBATHY3D (swisstopo), and collects the useful places around the dive sites from
OpenStreetMap. It runs on a workstation, on demand. The website never calls it.

## Status

Step 1 of the plan (`docs/architecture.md`) is done. The pipeline reads the tiles, stitches them and writes two
files:

- `isobaths.pmtiles`: isobaths every metre (relief smoothed to 1 m), with the attributes `depth` (m) and
  `rank` (1, 5 or 10), in WGS84. Zooms 10 to 16: 10 m lines from zoom 10, 5 m lines from 14, the others from 15.
- `depth.pmtiles`: the raw (unsmoothed) depth, interpolated between cells, as 512 px PNG tiles.
  Zooms 9 to 16: a whole lake on screen already shows its depth.

## Data

- Source: [swissBATHY3D](https://www.swisstopo.admin.ch/en/height-model-swissbathy3d), 1 km² tiles in ESRI ASCII
  format, heights in metres. Cells are 1 m wide for most lakes, 2 m for Lake Geneva and Lake Maggiore, 3 m for Lake
  Constance.
- 1 m and 2 m data keeps its cells. Coarser data is resampled to 2 m, which adds no detail: the bounds need not line up
  with its grid, and memory stays low.
- Not every tile has 1000 by 1000 cells: some, at the lake's edge, are cut short.
- Raw files go in `data/` and the website's tiles in `public/tiles/<lake>/` (option `--out`); Git ignores both.

## Parameters of the first site

| Parameter | Value |
| --- | --- |
| Site | Boudry plage, Lake Neuchâtel |
| LV95 bounds | E 2 556 400 to 2 557 600, N 1 199 300 to 1 201 300 |
| Lake reference level | 429.3 m, provisional value to confirm with swisstopo |

## Installation

Python 3.12 or newer is required: the `python3` of a fresh macOS is older and `pip install` fails on the pinned
numpy version.

```bash
python3 -m venv .venv
.venv/bin/pip install -r pipeline/requirements.txt
brew install tippecanoe
```

## Usage

From the repository root, for Boudry:

```bash
.venv/bin/python pipeline/build_site.py --tiles data/lac-neuchatel \
  --bounds 2556400 1199300 2557600 1201300 --lake-level 429.3 --out public/tiles/boudry
```

- `--bounds`: west, south, east, north, in whole LV95 metres.
- `--lake-level`: lake level in metres, in the tiles' height system (LN02).
- Output files: `public/tiles/boudry/isobaths.pmtiles` (layer `isobaths`) and `public/tiles/boudry/depth.pmtiles`.
  They are replaced on every run and served by the local website; Git ignores them.
- Smoothing and contours are computed in blocks of 2,000 × 2,000 cells: the result is the same as over the whole
  bounds at once, but memory stays reasonable.
- To check them: open the files on https://pmtiles.io.

### The whole of Lake Neuchâtel

```bash
.venv/bin/python pipeline/build_site.py --tiles data/lacneuchatel \
  --bounds 2538000 1181000 2572000 1211000 --lake-level 429.3 --out public/tiles/neuchatel
```

Measured peak memory: about 13.6 GB. Measured time: about 13 minutes.

### Adding a water body

The `lakes` table holds every water body: lakes, rivers and ponds. `kind` is `lake`, `river` or `pond`, and `lake` when
left out. A name has 1 to 80 characters, and two names that differ only by capitals, accents, apostrophe style or
spaces are refused. The id holds only lowercase letters, digits and hyphens.

`name` is the French name. `name_de` and `name_en` are optional and follow the same rules, each language on its own.
Fill in only names really in use: the French name stands in for a missing one.

**Without a depth map**, one row in the Supabase SQL editor is enough. Leave out the level, the bounds and the tiles
address: the database accepts all three or none. Wait until the version of the site that knows water bodies without a
map is online: the previous one would ask for tiles that do not exist.

```sql
insert into public.lakes (id, name, name_de, name_en, kind) values ('aare', 'Aar', 'Aare', 'Aare', 'river');
```

To add names to a water body that already exists:

```sql
update public.lakes set name_de = 'Zugersee', name_en = 'Lake Zug' where id = 'zug';
```

**With a depth map**, follow the four steps below. For a water body that already exists without a map, step 3 updates its
row instead of adding one.

1. Build the tiles. The bounds can be read from the swissBATHY3D tile names, which give the south-west corner in
   kilometres (`swissBATHY3D_CHLV95_LN02_2676_1224.asc`: E 2,676 km, N 1,224 km). West and south: the smallest
   values, in metres. East and north: the largest, plus 1 km. Example for Lake Zug:

   ```bash
   .venv/bin/python pipeline/build_site.py --tiles data/zugersee \
     --bounds 2676000 1212000 2683000 1227000 --lake-level 413.6 --out public/tiles/zug
   ```

2. Upload `depth.pmtiles` and `isobaths.pmtiles` by hand to the host, in `/tiles/<id>/` (here `/tiles/zug/`).
3. Declare the lake in the database, in the Supabase SQL editor, with the same bounds. `tiles_url` is
   `/tiles/<id>`, with no trailing slash: the database refuses any other form. For a new water body:

   ```sql
   insert into public.lakes (id, name, name_de, name_en, lake_level_m, bounds, tiles_url) values
     ('zug', 'Lac de Zoug', 'Zugersee', 'Lake Zug', 413.60,
      extensions.st_transform(extensions.st_makeenvelope(2676000, 1212000, 2683000, 1227000, 2056), 4326)::extensions.geography,
      '/tiles/zug');
   ```

   For one that already exists without a map:

   ```sql
   update public.lakes
   set lake_level_m = 413.60,
       bounds = extensions.st_transform(extensions.st_makeenvelope(2676000, 1212000, 2683000, 1227000, 2056), 4326)::extensions.geography,
       tiles_url = '/tiles/zug'
   where id = 'zug';
   ```

4. Assign the sites concerned: a site keeps the water body it has, or none, until someone changes it. In the SQL editor,
   list those whose entry point is within the new bounds:

   ```sql
   select s.id, s.name, s.lake_id
   from public.sites s
   join public.lakes l on l.id = 'zug' and extensions.st_covers(l.bounds, s.entry)
   where s.deleted_at is null and s.lake_id is distinct from l.id
   order by s.name;
   ```

   The bounds are wider than the lake: a site listed may be on a river or on a neighbouring lake, as its diver chose.
   Then assign those that are on the lake, as in
   [Assigning sites to water bodies](../docs/administration.md#assigning-sites-to-water-bodies).

### Reading the depth

Each pixel of `depth.pmtiles` encodes a height relative to the lake level (Mapbox terrain-RGB):
`h = -10000 + (R × 65536 + G × 256 + B) × 0.1`, in metres. Under water `h` is negative and the depth is `-h`.
A height of 0 means "no depth": land, outside the bounds or missing data.

## Useful places

`places.py` collects defibrillators, parking, toilets and public transport stops from OpenStreetMap, for the `places`
table. Run it again to refresh them, or after many new sites: defibrillators and toilets cover the whole country, but
parking and stops are only collected within 2 km of a site.

1. Export the sites as `data/places/sites.csv`: run this in the Supabase SQL editor with the row limit set to
   « No limit », then download the result as CSV.

   ```sql
   select id, extensions.st_y(entry::extensions.geometry) as lat, extensions.st_x(entry::extensions.geometry) as lon
   from public.sites
   where deleted_at is null;
   ```

2. Collect the places. `data/places/places.csv` is replaced only once every answer is complete. If the server is
   overloaded, the script stops: run it again later.

   ```bash
   .venv/bin/python pipeline/places.py --sites data/places/sites.csv --out data/places
   ```

3. Load the file: see « Loading or refreshing the useful places » in `docs/administration.md`.

Private and closed places are left out, as are sites and places far from Switzerland.

## Tests

```bash
.venv/bin/pytest pipeline
```
