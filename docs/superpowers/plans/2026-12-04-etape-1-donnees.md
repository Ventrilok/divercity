# Étape 1, données de carte : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Une commande qui produit `isobaths.pmtiles` et `depth.pmtiles` pour l'emprise d'un lac, à partir des
tuiles swissBATHY3D.

**Architecture:** Pipeline Python dans `pipeline/`, un module par responsabilité : lecture et sélection des tuiles,
lissage, conversions de coordonnées, isobathes (contourpy puis tippecanoe), profondeur (échantillonnage, codage
terrain-RGB, Pillow, pmtiles). La commande `build_site.py` enchaîne le tout. Les tests tournent sur de petites
grilles inventées.

**Tech Stack:** Python 3.14 en local, 3.12 en CI ; numpy, contourpy, pyproj, Pillow, pmtiles ; tippecanoe par
Homebrew ; pytest.

**Spec:** `docs/superpowers/specs/2026-12-04-etape-1-donnees-design.md`

## Global Constraints

- Code, identifiants, commentaires, messages d'erreur et de commit en anglais. Documentation en français.
- Fichier de 200 lignes au plus, fonction de 50 lignes au plus, 4 paramètres au plus, complexité 10 au plus,
  3 niveaux d'imbrication au plus.
- Unités dans les noms : `_m`, `_deg`, `_px`.
- Rien d'écrit en dur pour Boudry dans le code. Les tests n'utilisent jamais `data/`.
- Aucune donnée brute ni fichier `.pmtiles` dans Git.
- Dépendances autorisées, toutes en `==` dans `pipeline/requirements.txt` : numpy, contourpy, pyproj, pillow,
  pmtiles, pytest. tippecanoe par Homebrew, absent de la CI. Aucune autre.
- Contrat de sortie : zooms 12 à 16 ; attribution `Source : Office fédéral de topographie swisstopo` ; couche
  `isobaths`, propriétés `depth` (entier, m) et `rank` (1, 5, 10), zoom d'apparition rang 10 → 12, rang 5 → 14,
  rang 1 → 15 ; raster PNG RGB 512 px, `h = -10000 + (R × 65536 + G × 256 + B) × 0.1`, `h` négatif sous l'eau,
  0 sinon.
- Lissage gaussien d'écart-type 1 m pour les courbes seulement. Profondeur brute, interpolée bilinéairement, dans
  `depth.pmtiles`.
- Chaque demande de fusion de code reste sous 400 lignes modifiées.
- Python du projet : `.venv/bin/python`, `.venv/bin/pytest`.
- Chaque message de commit se termine par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Chaque
  description de demande de fusion, en français, se termine par
  `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
- Pousser une branche et ouvrir une demande de fusion seulement après l'accord du propriétaire.

## Review Focus

1. Aucune tuile dans l'emprise (mauvais dossier, emprise hors du lac) : arrêt avec un message clair, aucun fichier
   écrit. Test dans la tâche 5.
2. Niveau du lac mal saisi, aucune cellule sous ce niveau : arrêt avec un message clair. Test dans la tâche 5.
3. Emprise inversée (ouest ≥ est ou sud ≥ nord) : la commande refuse. Test dans la tâche 5.
4. Premier lancement, dossier de sortie absent : il est créé. Test dans la tâche 9 ; côté isobathes, créé aussi
   mais non testé (tippecanoe absent en CI).
5. Relance après un changement du niveau du lac : les fichiers existants sont remplacés. Test dans la tâche 9 ;
   `--force` pour tippecanoe.

## Demandes de fusion

| Demande | Branche | Tâches |
| --- | --- | --- |
| Conception et plan | `step-1-design` | 0 |
| 1a, isobathes | `step-1a-isobaths`, depuis `main` | 1 à 5 |
| 1b, profondeur | `step-1b-depth`, depuis `main` après fusion de 1a (sinon depuis `step-1a-isobaths`) | 6 à 9 |

Si 1a dépasse 400 lignes, les tâches 1 et 2 partent dans une demande de fusion à part.

## Fichiers

| Fichier | Rôle | Tâches |
| --- | --- | --- |
| `pipeline/swissbathy.py` | Lecture des tuiles, sélection par en-tête, attribution | 1 |
| `pipeline/smoothing.py` | Lissage gaussien qui ignore les cellules sans données | 2 |
| `pipeline/coords.py` | Conversions LV95, WGS84, Web Mercator avec pyproj | 3, 7 |
| `pipeline/isobaths.py` | Courbes, rangs, entités GeoJSON, appel à tippecanoe | 4, 5 |
| `pipeline/build_site.py` | Commande | 5, 9 |
| `pipeline/terrain_rgb.py` | Codage et décodage terrain-RGB | 6 |
| `pipeline/web_tiles.py` | Tuiles web couvrant une emprise, centres des pixels | 7 |
| `pipeline/depth_tiles.py` | Échantillonnage, écriture de `depth.pmtiles` | 8, 9 |
| `pipeline/test_<module>.py` | Tests, à côté de chaque module | toutes |
| `pipeline/requirements.txt`, `pipeline/README.md` | Dépendances figées, mode d'emploi | 1, 3, 4, 5, 9 |

---

### Task 0: Conception et plan dans Git

- [ ] **Step 1:** `git switch main && git pull && git switch -c step-1-design`
- [ ] **Step 2:** `git add docs/superpowers && git commit -m "Add step 1 design and implementation plan"`
- [ ] **Step 3:** Après accord : `git push -u origin step-1-design`, puis `gh pr create` avec le titre
  « Étape 1 : conception et plan ».

### Task 1: Sélection des tuiles par en-tête

**Files:**
- Modify: `pipeline/swissbathy.py`, `pipeline/test_swissbathy.py`, `pipeline/requirements.txt`, `pipeline/README.md`

**Interfaces:**
- Produces: `read_bounds(path: Path) -> Bounds` ; `tiles_in_bounds(folder: Path, bounds: Bounds) -> list[Path]`,
  triée ; `ATTRIBUTION = "Source : Office fédéral de topographie swisstopo"`.

- [ ] **Step 1: Préparer l'environnement**

`git switch main && git switch -c step-1a-isobaths`, puis `python3 -m venv .venv` et
`.venv/bin/pip install -r pipeline/requirements.txt`. Remplacer les plages de `requirements.txt` par les versions
installées (`.venv/bin/pip freeze`) : `numpy==…`, `pytest==…`. Dans le README, section « Installation » :
environnement virtuel, `pip install -r pipeline/requirements.txt`, `brew install tippecanoe`.

Run: `.venv/bin/pytest pipeline` → Expected: `4 passed`

- [ ] **Step 2: Écrire les tests qui échouent**

```python
def test_tiles_in_bounds_keeps_tiles_that_overlap_by_their_header(tmp_path: Path) -> None:
    inside = write_tile(tmp_path / "swissBATHY3D_CHLV95_LN02_9999_9999.asc", 100, 200, [[1, 2], [3, 4]])
    write_tile(tmp_path / "touching.asc", 102, 200, [[1, 2], [3, 4]])
    write_tile(tmp_path / "far.asc", 500, 500, [[1]])
    (tmp_path / "tiles.txt").write_text("Directory listing\n")

    assert tiles_in_bounds(tmp_path, Bounds(101, 201, 102, 202)) == [inside]


def test_read_bounds_ignores_the_grid_values(tmp_path: Path) -> None:
    path = tmp_path / "tile.asc"
    path.write_text(
        "ncols 3\nnrows 1\nxllcorner 2556000\nyllcorner 1199000\ncellsize 1\nnodata_value -9999\nnot a grid\n"
    )

    assert read_bounds(path) == Bounds(2556000, 1199000, 2556003, 1199001)
```

- [ ] **Step 3:** Run: `.venv/bin/pytest pipeline/test_swissbathy.py -v` → Expected: FAIL, `ImportError` sur
  `read_bounds`.
- [ ] **Step 4: Implémenter `read_bounds` et `tiles_in_bounds` dans `pipeline/swissbathy.py`**

Lecture de l'en-tête partagée entre `read_tile` et `read_bounds`, avec le même refus des cellules différentes de
1 m. `tiles_in_bounds` parcourt `folder.glob("*.asc")` et garde les tuiles dont l'intersection avec l'emprise a
une surface non nulle (`west < bounds.east`, `east > bounds.west`, idem nord et sud). Ajouter `ATTRIBUTION`.

- [ ] **Step 5:** Run: `.venv/bin/pytest pipeline -v` → Expected: `6 passed`
- [ ] **Step 6:** Commit `Select swissBATHY3D tiles by header` (fichiers de la tâche).

### Task 2: Lissage

**Files:**
- Create: `pipeline/smoothing.py`, `pipeline/test_smoothing.py`

**Interfaces:**
- Produces: `smooth(grid_m: np.ndarray, sigma_m: float) -> np.ndarray`, même forme, cellules de 1 m, NaN pour
  « sans données ».

- [ ] **Step 1: Écrire les tests qui échouent**

```python
def test_smooth_leaves_a_plane_unchanged_away_from_the_edges() -> None:
    grid = np.tile(400.0 - 0.5 * np.arange(20), (20, 1))

    assert np.allclose(smooth(grid, sigma_m=1.0)[3:-3, 3:-3], grid[3:-3, 3:-3], atol=1e-4)


def test_smooth_keeps_missing_cells_missing() -> None:
    grid = np.full((9, 9), 400.0)
    grid[4, 4] = np.nan

    smoothed = smooth(grid, sigma_m=1.0)

    assert np.isnan(smoothed[4, 4])
    assert np.isfinite(smoothed).sum() == 80


def test_smooth_does_not_pull_cells_next_to_a_hole_towards_zero() -> None:
    grid = np.full((9, 9), 400.0)
    grid[4, 4] = np.nan

    neighbours = smooth(grid, sigma_m=1.0)[3:6, 3:6]

    assert np.allclose(neighbours[np.isfinite(neighbours)], 400.0, atol=1e-4)
```

- [ ] **Step 2:** Run: `.venv/bin/pytest pipeline/test_smoothing.py -v` → Expected: FAIL, module absent.
- [ ] **Step 3: Implémenter `smooth` dans `pipeline/smoothing.py`**

Convolution normalisée : noyau gaussien 1D tronqué à `ceil(3 × sigma_m)` cellules, appliqué sur les deux axes
avec des bords à zéro, à la fois aux valeurs (NaN remplacés par 0) et au masque des cellules valides ; résultat =
quotient des deux sur les cellules valides, NaN ailleurs. numpy seulement, calcul en float64.

- [ ] **Step 4:** Run: `.venv/bin/pytest pipeline -v` → Expected: `9 passed`
- [ ] **Step 5:** Commit `Add gap-aware Gaussian smoothing`.

### Task 3: Conversion LV95 vers WGS84

**Files:**
- Create: `pipeline/coords.py`, `pipeline/test_coords.py`
- Modify: `pipeline/requirements.txt` (`pyproj==` version installée)

**Interfaces:**
- Produces: `lv95_to_wgs84(e_m: np.ndarray, n_m: np.ndarray) -> tuple[np.ndarray, np.ndarray]`, qui renvoie
  `(lon_deg, lat_deg)`.

- [ ] **Step 1: Écrire le test qui échoue**

```python
def test_lv95_origin_is_the_bern_observatory() -> None:
    lon_deg, lat_deg = lv95_to_wgs84(np.array([2_600_000.0]), np.array([1_200_000.0]))

    assert abs(lon_deg[0] - 7.43864) < 2e-5
    assert abs(lat_deg[0] - 46.95108) < 2e-5
```

- [ ] **Step 2:** Run: `.venv/bin/pytest pipeline/test_coords.py -v` → Expected: FAIL, module absent.
- [ ] **Step 3: Implémenter `lv95_to_wgs84` dans `pipeline/coords.py`**

`.venv/bin/pip install pyproj`, figer la version. Un `Transformer.from_crs("EPSG:2056", "EPSG:4326",
always_xy=True)` créé une fois au niveau du module.

- [ ] **Step 4:** Run: `.venv/bin/pytest pipeline -v` → Expected: `10 passed`
- [ ] **Step 5:** Commit `Convert LV95 to WGS84 with pyproj`.

### Task 4: Courbes et entités GeoJSON

**Files:**
- Create: `pipeline/isobaths.py`, `pipeline/test_isobaths.py`
- Modify: `pipeline/requirements.txt` (`contourpy==` version installée)

**Interfaces:**
- Consumes: `Bounds` (`swissbathy`), `lv95_to_wgs84` (tâche 3).
- Produces: `MIN_ZOOM_BY_RANK = {10: 12, 5: 14, 1: 15}` ; `rank(depth_m: int) -> int` ;
  `isobath_lines(elevation_m: np.ndarray, bounds: Bounds, lake_level_m: float) -> list[tuple[int, np.ndarray]]`,
  chaque élément `(profondeur en m, tableau (N, 2) de points LV95 [e, n])` ;
  `to_features(lines: list[tuple[int, np.ndarray]]) -> list[dict]`.

- [ ] **Step 1: Écrire les tests qui échouent**

```python
LAKE_M = 429.3
BOUNDS = Bounds(2556400, 1199300, 2556500, 1199400)


def sloping_bed() -> np.ndarray:
    """0.95 m above the lake at the west edge, 0.1 m deeper every metre eastwards."""
    return np.tile(LAKE_M + 0.95 - 0.1 * np.arange(100), (100, 1))


def test_rank_marks_every_tenth_and_every_fifth_metre() -> None:
    assert [rank(d) for d in (10, 20, 5, 15, 1, 7)] == [10, 10, 5, 5, 1, 1]


def test_isobath_lines_run_every_metre_from_one_metre_down() -> None:
    lines = isobath_lines(sloping_bed(), BOUNDS, LAKE_M)

    assert sorted({depth for depth, _ in lines}) == list(range(1, 9))
    three_m = [points for depth, points in lines if depth == 3]
    assert len(three_m) == 1
    assert np.allclose(three_m[0][:, 0], BOUNDS.west + 40.0, atol=1e-6)


def test_isobath_lines_stop_at_missing_data() -> None:
    bed = sloping_bed()
    bed[40:60, :] = np.nan

    assert len([p for depth, p in isobath_lines(bed, BOUNDS, LAKE_M) if depth == 3]) == 2


def test_isobath_lines_are_empty_when_nothing_lies_below_the_lake() -> None:
    assert isobath_lines(np.full((5, 5), LAKE_M + 1.0), Bounds(0, 0, 5, 5), LAKE_M) == []


def test_to_features_carry_depth_rank_and_zoom_in_lon_lat_order() -> None:
    line = np.array([[2556760.0, 1199900.0], [2556760.0, 1199910.0]])

    feature = to_features([(5, line)])[0]

    assert feature["properties"] == {"depth": 5, "rank": 5}
    assert feature["tippecanoe"] == {"minzoom": 14}
    lon_deg, lat_deg = feature["geometry"]["coordinates"][0]
    assert 6.86 < lon_deg < 6.88
    assert 46.94 < lat_deg < 46.96
```

- [ ] **Step 2:** Run: `.venv/bin/pytest pipeline/test_isobaths.py -v` → Expected: FAIL, module absent.
- [ ] **Step 3: Implémenter `rank`, `isobath_lines`, `to_features` dans `pipeline/isobaths.py`**

`.venv/bin/pip install contourpy`, figer la version. `contour_generator(x=centres e, y=centres n,
z=np.ma.masked_invalid(elevation_m), line_type=LineType.Separate)` ; centres : `west + c + 0.5`,
`north - r - 0.5`. Niveaux `lake_level_m - d` pour `d` de 1 à `floor(lake_level_m - min)` ; liste vide si aucune
cellule n'est sous le niveau. `to_features` : `LineString`, coordonnées `[lon, lat]` arrondies à 7 décimales,
membre `"tippecanoe": {"minzoom": MIN_ZOOM_BY_RANK[rank]}`.

- [ ] **Step 4:** Run: `.venv/bin/pytest pipeline -v` → Expected: `15 passed`
- [ ] **Step 5:** Commit `Extract isobaths with contourpy`.

### Task 5: tippecanoe et commande

**Files:**
- Modify: `pipeline/isobaths.py`, `pipeline/README.md`
- Create: `pipeline/build_site.py`, `pipeline/test_build_site.py`

**Interfaces:**
- Consumes: `tiles_in_bounds`, `read_tile`, `mosaic`, `ATTRIBUTION` (tâche 1) ; `smooth` (tâche 2) ;
  `isobath_lines`, `to_features` (tâche 4) ; `write_tile` importé de `test_swissbathy` dans les tests.
- Produces: `write_isobaths_pmtiles(features: list[dict], output: Path) -> None` ; dans `build_site.py` :
  `SMOOTHING_SIGMA_M = 1.0`, `Options` (dataclass figée : `tiles_dir: Path`, `bounds: Bounds`,
  `lake_level_m: float`, `out_dir: Path`), `parse_options(argv: list[str]) -> Options`,
  `main(argv: list[str] | None = None) -> None`. Ligne de commande :
  `build_site.py --tiles DIR --bounds WEST SOUTH EAST NORTH --lake-level M --out DIR`.

- [ ] **Step 1: Écrire les tests qui échouent**

```python
def args(tiles: str, bounds: list[str], out: str) -> list[str]:
    return ["--tiles", tiles, "--bounds", *bounds, "--lake-level", "429.3", "--out", out]


def test_parse_options_reads_bounds_as_west_south_east_north() -> None:
    options = parse_options(args("data/lac-neuchatel", ["2556400", "1199300", "2557600", "1201300"], "data/boudry"))

    assert options == Options(
        Path("data/lac-neuchatel"), Bounds(2556400, 1199300, 2557600, 1201300), 429.3, Path("data/boudry")
    )


def test_parse_options_refuses_inverted_bounds() -> None:
    with pytest.raises(SystemExit):
        parse_options(args("data/lac-neuchatel", ["2557600", "1199300", "2556400", "1201300"], "data/boudry"))


def test_main_stops_when_no_tile_covers_the_bounds(tmp_path: Path) -> None:
    with pytest.raises(SystemExit, match="No swissBATHY3D tile"):
        main(args(str(tmp_path), ["0", "0", "10", "10"], str(tmp_path / "out")))
    assert not (tmp_path / "out").exists()


def test_main_stops_when_nothing_lies_below_the_lake_level(tmp_path: Path) -> None:
    write_tile(tmp_path / "tile.asc", 0, 0, [[430.0, 431.0], [432.0, 433.0]])

    with pytest.raises(SystemExit, match="below the lake level"):
        main(args(str(tmp_path), ["0", "0", "2", "2"], str(tmp_path / "out")))
    assert not (tmp_path / "out").exists()
```

- [ ] **Step 2:** Run: `.venv/bin/pytest pipeline/test_build_site.py -v` → Expected: FAIL, module absent.
- [ ] **Step 3: Implémenter `write_isobaths_pmtiles`, `parse_options` et `main`**

`write_isobaths_pmtiles` crée `output.parent`, puis lance `tippecanoe` avec le GeoJSON (`FeatureCollection`) sur
l'entrée standard et `check=True` :
`--output=<output> --force --layer=isobaths --minimum-zoom=12 --maximum-zoom=16 --no-feature-limit
--no-tile-size-limit --attribution=<ATTRIBUTION>`.

`parse_options` : `argparse`, `parser.error` si `west >= east` ou `south >= north`. `main`, dans cet ordre :
tuiles de l'emprise, sinon `SystemExit("No swissBATHY3D tile intersects the bounds in <dossier>")` ; mosaïque ;
aucune cellule sous le niveau, sinon `SystemExit("No lake bed below the lake level within the bounds")` ;
`isobath_lines(smooth(…, SMOOTHING_SIGMA_M), …)` ; `write_isobaths_pmtiles(…, out_dir / "isobaths.pmtiles")`.
Point d'entrée `if __name__ == "__main__": main()`.

- [ ] **Step 4:** Run: `.venv/bin/pytest pipeline -v` → Expected: `19 passed`
- [ ] **Step 5: README** — « État » mis à jour ; « Utilisation » : la commande pour Boudry
  (`data/lac-neuchatel`, `2556400 1199300 2557600 1201300`, `429.3`, `data/boudry`), les fichiers produits, le
  niveau du lac en LN02.
- [ ] **Step 6: Lancer sur Boudry**

`brew install tippecanoe`, puis
`.venv/bin/python pipeline/build_site.py --tiles data/lac-neuchatel --bounds 2556400 1199300 2557600 1201300
--lake-level 429.3 --out data/boudry`.
Expected : `data/boudry/isobaths.pmtiles` existe. Ouvert dans https://pmtiles.io (fichier local) : couche
`isobaths`, lignes au bord du lac à Boudry. Le propriétaire compare la forme avec son essai.

- [ ] **Step 7:** Run: `npm run check` et `.venv/bin/pytest pipeline` → Expected: tout passe.
- [ ] **Step 8:** Commit `Add build_site command and isobath tiles`. Vérifier `git diff --shortstat main...HEAD`
  ≤ 400 lignes, sinon découper (tâches 1 et 2 à part).
- [ ] **Step 9:** Après accord : push, `gh pr create` « Étape 1a : isobathes ». Si la CI échoue faute de version
  pour Python 3.12, passer `python-version` à `"3.14"` dans `.github/workflows/ci.yml`.

### Task 6: Codage terrain-RGB

**Files:**
- Create: `pipeline/terrain_rgb.py`, `pipeline/test_terrain_rgb.py`

**Interfaces:**
- Produces: `encode(height_m: np.ndarray) -> np.ndarray`, uint8 de forme `height_m.shape + (3,)`, NaN codé
  comme 0 m ; `decode(rgb: np.ndarray) -> np.ndarray`, hauteurs en m. `decode` documente la lecture que fera le
  site.

- [ ] **Step 1:** Branche : `git switch main && git pull && git switch -c step-1b-depth`.
- [ ] **Step 2: Écrire les tests qui échouent**

```python
def test_encode_follows_the_mapbox_terrain_rgb_formula() -> None:
    assert encode(np.array([0.0])).tolist() == [[1, 134, 160]]
    assert encode(np.array([-128.1])).tolist() == [[1, 129, 159]]


def test_heights_read_back_to_the_nearest_ten_centimetres() -> None:
    assert decode(encode(np.array([-12.34])))[0] == pytest.approx(-12.3)


def test_missing_heights_read_back_as_no_depth() -> None:
    assert decode(encode(np.array([np.nan])))[0] == 0.0
```

- [ ] **Step 3:** Run: `.venv/bin/pytest pipeline/test_terrain_rgb.py -v` → Expected: FAIL, module absent.
- [ ] **Step 4: Implémenter `encode` et `decode`** — en entiers pour que 0 m se relise exactement 0 :
  `v = rint(h × 10) + 100000` (NaN remplacé par 0 avant), `R = v // 65536`, `G = (v // 256) % 256`,
  `B = v % 256` ; `decode` = `(R × 65536 + G × 256 + B - 100000) / 10`.
- [ ] **Step 5:** Run: `.venv/bin/pytest pipeline -v` → Expected: `22 passed`
- [ ] **Step 6:** Commit `Add terrain-RGB encoding`.

### Task 7: Tuiles web et conversions inverses

**Files:**
- Create: `pipeline/web_tiles.py`, `pipeline/test_web_tiles.py`
- Modify: `pipeline/coords.py`, `pipeline/test_coords.py`

**Interfaces:**
- Consumes: `lv95_to_wgs84` (tâche 3), `Bounds`.
- Produces: `TILE_SIZE_PX = 512` ;
  `tiles_covering(lonlat_bounds: tuple[float, float, float, float], zoom: int) -> list[tuple[int, int]]`, des
  `(x, y)` XYZ avec y = 0 au nord, emprise `(ouest, sud, est, nord)` en degrés ;
  `pixel_centers(zoom: int, x: int, y: int) -> tuple[np.ndarray, np.ndarray]`, en mètres EPSG:3857, de forme
  (512, 512), ligne 0 au nord ;
  `web_mercator_to_lv95(x_m: np.ndarray, y_m: np.ndarray) -> tuple[np.ndarray, np.ndarray]`, qui renvoie
  `(e_m, n_m)` ; `bounds_to_lonlat(bounds: Bounds) -> tuple[float, float, float, float]`, enveloppe des quatre
  coins.

- [ ] **Step 1: Écrire les tests qui échouent**

```python
HALF_WORLD_M = 20037508.342789244


def test_tiles_covering_splits_the_world_by_quadrant() -> None:
    assert tiles_covering((-180.0, -85.0, 180.0, 85.0), 0) == [(0, 0)]
    assert tiles_covering((10.0, 10.0, 20.0, 20.0), 1) == [(1, 0)]
    assert sorted(tiles_covering((-1.0, -1.0, 1.0, 1.0), 1)) == [(0, 0), (0, 1), (1, 0), (1, 1)]


def test_pixel_centers_start_half_a_pixel_inside_the_north_west_corner() -> None:
    x_m, y_m = pixel_centers(0, 0, 0)
    half_pixel_m = HALF_WORLD_M / TILE_SIZE_PX

    assert x_m.shape == (512, 512)
    assert x_m[0, 0] == pytest.approx(-HALF_WORLD_M + half_pixel_m)
    assert y_m[0, 0] == pytest.approx(HALF_WORLD_M - half_pixel_m)
    assert x_m[0, 1] > x_m[0, 0] and y_m[1, 0] < y_m[0, 0]
```

Dans `pipeline/test_coords.py` :

```python
def test_web_mercator_and_lv95_agree_at_boudry() -> None:
    lon_deg, lat_deg = lv95_to_wgs84(np.array([2556760.0]), np.array([1199900.0]))
    x_m = np.radians(lon_deg) * 6378137.0
    y_m = np.log(np.tan(np.pi / 4 + np.radians(lat_deg) / 2)) * 6378137.0

    e_m, n_m = web_mercator_to_lv95(x_m, y_m)

    assert abs(e_m[0] - 2556760.0) < 0.01
    assert abs(n_m[0] - 1199900.0) < 0.01


def test_bounds_to_lonlat_encloses_boudry() -> None:
    west, south, east, north = bounds_to_lonlat(Bounds(2556400, 1199300, 2557600, 1201300))

    assert 6.86 < west < east < 6.89
    assert 46.94 < south < north < 46.97
```

- [ ] **Step 2:** Run: `.venv/bin/pytest pipeline/test_web_tiles.py pipeline/test_coords.py -v` → Expected: FAIL.
- [ ] **Step 3: Implémenter** — indices de tuile : `x = floor((lon + 180) / 360 × 2^z)`,
  `y = floor((1 - asinh(tan(lat)) / π) / 2 × 2^z)`, bornés à `[0, 2^z - 1]`, toutes les tuiles entre les coins
  nord-ouest et sud-est inclus. Centre du pixel `(r, c)` : `-HALF + (x × 512 + c + 0.5) × res` et
  `HALF - (y × 512 + r + 0.5) × res`, avec `res = 2 × HALF / (512 × 2^z)`. `web_mercator_to_lv95` :
  transformateur `EPSG:3857` vers `EPSG:2056`, `always_xy=True`.
- [ ] **Step 4:** Run: `.venv/bin/pytest pipeline -v` → Expected: `26 passed`
- [ ] **Step 5:** Commit `Add web tile grid and Web Mercator conversion`.

### Task 8: Échantillonnage bilinéaire

**Files:**
- Create: `pipeline/depth_tiles.py`, `pipeline/test_depth_tiles.py`

**Interfaces:**
- Produces:
  `sample_bilinear(grid_m: np.ndarray, bounds: Bounds, e_m: np.ndarray, n_m: np.ndarray) -> np.ndarray`, de même
  forme que `e_m`. La cellule `(r, c)` est centrée en `(west + c + 0.5, north - r - 0.5)`. Le résultat est NaN si
  l'un des quatre centres voisins manque ou si le point sort du rectangle des centres.

- [ ] **Step 1: Écrire les tests qui échouent**

```python
BOUNDS = Bounds(100, 200, 104, 203)


def plane() -> np.ndarray:
    e_m = 100.5 + np.arange(4)
    n_m = 202.5 - np.arange(3)
    return 2.0 * e_m[np.newaxis, :] + 3.0 * n_m[:, np.newaxis]


def test_sample_bilinear_is_exact_on_a_plane() -> None:
    e_m, n_m = np.array([101.2, 102.9]), np.array([201.7, 200.6])

    assert np.allclose(sample_bilinear(plane(), BOUNDS, e_m, n_m), 2.0 * e_m + 3.0 * n_m)


def test_sample_bilinear_has_no_value_outside_the_cell_centres() -> None:
    assert np.isnan(sample_bilinear(plane(), BOUNDS, np.array([100.2]), np.array([201.0]))[0])


def test_sample_bilinear_has_no_value_next_to_a_missing_cell() -> None:
    grid = plane()
    grid[1, 1] = np.nan

    assert np.isnan(sample_bilinear(grid, BOUNDS, np.array([101.0]), np.array([201.0]))[0])
```

- [ ] **Step 2:** Run: `.venv/bin/pytest pipeline/test_depth_tiles.py -v` → Expected: FAIL, module absent.
- [ ] **Step 3: Implémenter `sample_bilinear`** (numpy vectorisé).
- [ ] **Step 4:** Run: `.venv/bin/pytest pipeline -v` → Expected: `29 passed`
- [ ] **Step 5:** Commit `Add bilinear sampling of the elevation grid`.

### Task 9: Fichier de profondeur et commande

**Files:**
- Modify: `pipeline/depth_tiles.py`, `pipeline/test_depth_tiles.py`, `pipeline/build_site.py`,
  `pipeline/requirements.txt` (`pillow==`, `pmtiles==` versions installées), `pipeline/README.md`

**Interfaces:**
- Consumes: `to_depth`, `ATTRIBUTION` ; `bounds_to_lonlat`, `web_mercator_to_lv95`, `lv95_to_wgs84` ;
  `tiles_covering`, `pixel_centers`, `TILE_SIZE_PX` ; `encode`, `decode` ; `sample_bilinear`.
- Produces:
  `write_depth_pmtiles(elevation_m: np.ndarray, bounds: Bounds, lake_level_m: float, output: Path) -> None`.

- [ ] **Step 1: Écrire le test de bout en bout qui échoue**

Aide de test `pixel_at(reader: Reader, zoom: int, lon_deg: float, lat_deg: float) -> tuple[np.ndarray, int, int, int, int]` :
pixel mondial = `((lon + 180) / 360, (1 - asinh(tan(lat)) / π) / 2) × 2^z × 512`, tuile = division entière par
512, PNG lu avec `reader.get(z, x, y)` puis `np.asarray(Image.open(io.BytesIO(…)))` ; renvoie
`(rgb de la tuile, x, y, ligne, colonne)`.

```python
LAKE_M = 429.3
GRID = Bounds(2556400, 1199300, 2556600, 1199500)


def sloping_bed() -> np.ndarray:
    return np.tile(LAKE_M + 1.0 - 0.1 * (0.5 + np.arange(200)), (200, 1))


def test_depth_file_gives_back_the_depth_at_every_zoom(tmp_path: Path) -> None:
    output = tmp_path / "boudry" / "depth.pmtiles"
    write_depth_pmtiles(sloping_bed(), GRID, LAKE_M, output)
    write_depth_pmtiles(sloping_bed(), GRID, LAKE_M, output)  # a rerun replaces the file
    lon_deg, lat_deg = lv95_to_wgs84(np.array([2556550.0]), np.array([1199400.0]))

    with output.open("r+b") as file:
        reader = Reader(MmapSource(file))
        assert (reader.header()["min_zoom"], reader.header()["max_zoom"]) == (12, 16)
        assert reader.metadata()["attribution"] == ATTRIBUTION
        for zoom in range(12, 17):
            rgb, x, y, row, col = pixel_at(reader, zoom, lon_deg[0], lat_deg[0])
            x_m, y_m = pixel_centers(zoom, x, y)
            e_m, _ = web_mercator_to_lv95(x_m[row, col], y_m[row, col])
            assert decode(rgb[row, col]) == pytest.approx(1.0 - 0.1 * (e_m - GRID.west), abs=0.06)


def test_depth_file_has_no_depth_outside_the_grid(tmp_path: Path) -> None:
    output = tmp_path / "depth.pmtiles"
    write_depth_pmtiles(sloping_bed(), GRID, LAKE_M, output)
    lon_deg, lat_deg = lv95_to_wgs84(np.array([2556550.0]), np.array([1199400.0]))

    with output.open("r+b") as file:
        rgb, x, y, _, _ = pixel_at(Reader(MmapSource(file)), 16, lon_deg[0], lat_deg[0])
    e_m, n_m = web_mercator_to_lv95(*pixel_centers(16, x, y))
    outside = (e_m < GRID.west) | (e_m > GRID.east) | (n_m < GRID.south) | (n_m > GRID.north)

    assert outside.any()
    assert np.all(decode(rgb[outside]) == 0.0)
```

- [ ] **Step 2:** Run: `.venv/bin/pytest pipeline/test_depth_tiles.py -v` → Expected: FAIL, `ImportError` sur
  `write_depth_pmtiles`.
- [ ] **Step 3: Implémenter `write_depth_pmtiles`**

`.venv/bin/pip install pillow pmtiles`, figer les versions. Constantes `MIN_ZOOM = 12`, `MAX_ZOOM = 16` répétées
de `isobaths.py` (deuxième usage : pas encore de factorisation). Créer `output.parent`, ouvrir en `"wb"`. Pour
chaque zoom et chaque tuile de `tiles_covering(bounds_to_lonlat(bounds), zoom)` : hauteurs
`-to_depth(sample_bilinear(elevation_m, bounds, *web_mercator_to_lv95(*pixel_centers(zoom, x, y))), lake_level_m)`,
puis `encode`, puis PNG avec `Image.fromarray(rgb)` (sans l'argument `mode`, obsolète dans les versions récentes
de Pillow). Écrire les tuiles par `zxy_to_tileid` croissant avec `pmtiles.writer.Writer`. En-tête :
`TileType.PNG`, `Compression.NONE`, zooms 12 et 16, emprise et centre en `*_e7`, `center_zoom` 14. Métadonnées :
`{"attribution": ATTRIBUTION}`.

- [ ] **Step 4:** Run: `.venv/bin/pytest pipeline -v` → Expected: `31 passed`
- [ ] **Step 5: Brancher la commande** — `main` appelle
  `write_depth_pmtiles(elevation_m, options.bounds, options.lake_level_m, options.out_dir / "depth.pmtiles")`
  après les isobathes, avec la mosaïque brute, non lissée.
- [ ] **Step 6: Réception sur Boudry**

Relancer la commande de la tâche 5 : `data/boudry/` contient les deux fichiers ; les deux s'ouvrent dans
https://pmtiles.io au bon endroit. Avec un script jetable, non commité : en trois points LV95, plateau
(2 556 800, 1 200 400), tombant (2 556 900, 1 200 400), fond (2 557 400, 1 199 700), comparer la profondeur du
pixel de zoom 16 qui contient le point à celle de la cellule brute qui le contient. Expected : écart ≤ 0.1 m au
plateau et au fond. Noter les trois relevés dans la demande de fusion.

- [ ] **Step 7:** README : « État » (étape 1 terminée), fichier `depth.pmtiles` et lecture de la profondeur
  (`profondeur = -h` si `h < 0`).
- [ ] **Step 8:** Run: `npm run check` et `.venv/bin/pytest pipeline` → Expected: tout passe.
- [ ] **Step 9:** Commit `Add depth tiles to build_site`, vérifier `git diff --shortstat main...HEAD` ≤ 400, puis
  après accord : push, `gh pr create` « Étape 1b : profondeur ».
