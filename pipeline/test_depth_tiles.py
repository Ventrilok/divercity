import io
import math
from pathlib import Path

import numpy as np
import pytest
from coords import lv95_to_wgs84, web_mercator_to_lv95
from depth_tiles import sample_bilinear, write_depth_pmtiles
from PIL import Image
from pmtiles.reader import MmapSource, Reader
from swissbathy import ATTRIBUTION, Bounds
from terrain_rgb import decode
from web_tiles import TILE_SIZE_PX, pixel_centers

BOUNDS = Bounds(100, 200, 104, 203)


def plane() -> np.ndarray:
    e_m = 100.5 + np.arange(4)
    n_m = 202.5 - np.arange(3)
    return 2.0 * e_m[np.newaxis, :] + 3.0 * n_m[:, np.newaxis]


def test_sample_bilinear_is_exact_on_a_plane() -> None:
    e_m, n_m = np.array([101.2, 102.9]), np.array([201.7, 200.6])

    assert np.allclose(sample_bilinear(plane(), BOUNDS, e_m, n_m), 2.0 * e_m + 3.0 * n_m)


def test_sample_bilinear_is_exact_on_two_metre_cells() -> None:
    bounds = Bounds(100, 200, 108, 206)
    cell_e_m, cell_n_m = np.meshgrid([101.0, 103.0, 105.0, 107.0], [205.0, 203.0, 201.0])

    value = sample_bilinear(2.0 * cell_e_m + 3.0 * cell_n_m, bounds, np.array([104.5]), np.array([202.2]))

    assert value[0] == pytest.approx(2.0 * 104.5 + 3.0 * 202.2)


def test_sample_bilinear_has_no_value_outside_the_cell_centres() -> None:
    assert np.isnan(sample_bilinear(plane(), BOUNDS, np.array([100.2]), np.array([201.0]))[0])


def test_sample_bilinear_has_no_value_next_to_a_missing_cell() -> None:
    grid = plane()
    grid[1, 1] = np.nan

    assert np.isnan(sample_bilinear(grid, BOUNDS, np.array([101.0]), np.array([201.0]))[0])


LAKE_M = 429.3
GRID = Bounds(2556400, 1199300, 2556600, 1199500)


def sloping_bed() -> np.ndarray:
    return np.tile(LAKE_M + 1.0 - 0.1 * (0.5 + np.arange(200)), (200, 1))


def pixel_at(
    reader: Reader, zoom: int, lon_deg: float, lat_deg: float
) -> tuple[np.ndarray, int, int, int, int]:
    """Read the tile holding a point; return its RGB pixels, its x and y, and the point's row and column."""
    mercator_y = math.asinh(math.tan(math.radians(lat_deg)))
    world_px = TILE_SIZE_PX * 2**zoom
    x_px = math.floor((lon_deg + 180.0) / 360.0 * world_px)
    y_px = math.floor((1.0 - mercator_y / math.pi) / 2.0 * world_px)
    x, y = x_px // TILE_SIZE_PX, y_px // TILE_SIZE_PX
    png = reader.get(zoom, x, y)
    return np.asarray(Image.open(io.BytesIO(png))), x, y, y_px % TILE_SIZE_PX, x_px % TILE_SIZE_PX


def test_depth_file_gives_back_the_depth_at_every_zoom(tmp_path: Path) -> None:
    output = tmp_path / "boudry" / "depth.pmtiles"
    write_depth_pmtiles(sloping_bed(), GRID, LAKE_M + 5.0, output)  # different content, so a rerun must replace it
    write_depth_pmtiles(sloping_bed(), GRID, LAKE_M, output)
    lon_deg, lat_deg = lv95_to_wgs84(np.array([2556550.0]), np.array([1199400.0]))

    with output.open("r+b") as file:
        reader = Reader(MmapSource(file))
        assert (reader.header()["min_zoom"], reader.header()["max_zoom"]) == (9, 16)
        assert reader.metadata()["attribution"] == ATTRIBUTION
        for zoom in range(9, 17):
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


def test_depth_file_has_no_depth_on_land(tmp_path: Path) -> None:
    output = tmp_path / "depth.pmtiles"
    write_depth_pmtiles(sloping_bed(), GRID, LAKE_M, output)
    lon_deg, lat_deg = lv95_to_wgs84(np.array([2556404.0]), np.array([1199400.0]))

    with output.open("r+b") as file:
        rgb, x, y, _, _ = pixel_at(Reader(MmapSource(file)), 16, lon_deg[0], lat_deg[0])
    e_m, n_m = web_mercator_to_lv95(*pixel_centers(16, x, y))
    land = (
        (e_m >= GRID.west) & (e_m < GRID.west + 9) & (n_m >= GRID.south) & (n_m <= GRID.north)
    )

    assert land.any()
    assert np.all(decode(rgb[land]) == 0.0)
