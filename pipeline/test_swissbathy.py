from pathlib import Path

import numpy as np
import pytest
from swissbathy import Bounds, mosaic, read_bounds, read_tile, tiles_in_bounds, to_depth


def write_tile(path: Path, west: int, south: int, rows: list[list[float]]) -> Path:
    header = (
        f"ncols {len(rows[0])}\nnrows {len(rows)}\n"
        f"xllcorner {west}\nyllcorner {south}\ncellsize 1\nnodata_value -9999\n"
    )
    body = "\n".join(" ".join(str(value) for value in row) for row in rows)
    path.write_text(header + body + "\n")
    return path


def test_read_tile_uses_the_header_and_marks_missing_cells(tmp_path: Path) -> None:
    path = write_tile(tmp_path / "tile.asc", 2556000, 1199000, [[420, -9999, 410], [400, 390, 380]])

    tile = read_tile(path)

    assert tile.bounds == Bounds(2556000, 1199000, 2556003, 1199002)
    assert tile.elevation_m.shape == (2, 3)
    assert np.isnan(tile.elevation_m[0, 1])
    assert tile.elevation_m[1, 2] == 380


def test_mosaic_places_tiles_with_north_at_the_top(tmp_path: Path) -> None:
    south_tile = read_tile(write_tile(tmp_path / "south.asc", 100, 200, [[1, 2], [3, 4]]))
    north_tile = read_tile(write_tile(tmp_path / "north.asc", 100, 202, [[5, 6]]))

    grid = mosaic([south_tile, north_tile], Bounds(100, 200, 102, 203))

    assert grid.tolist() == [[5, 6], [1, 2], [3, 4]]


def test_mosaic_crops_to_the_bounds_and_leaves_gaps_empty(tmp_path: Path) -> None:
    tile = read_tile(write_tile(tmp_path / "tile.asc", 100, 200, [[1, 2], [3, 4]]))

    grid = mosaic([tile], Bounds(101, 200, 103, 201))

    assert grid[0, 0] == 4
    assert np.isnan(grid[0, 1])


def test_to_depth_measures_from_the_lake_level_and_drops_land() -> None:
    elevation_m = np.array([[430.0, 429.3, 409.3]], dtype=np.float32)

    depth_m = to_depth(elevation_m, lake_level_m=429.3)

    assert np.isnan(depth_m[0, 0])
    assert np.isnan(depth_m[0, 1])
    assert depth_m[0, 2] == np.float32(20.0)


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


def test_tiles_in_bounds_names_the_file_whose_header_cannot_be_read(tmp_path: Path) -> None:
    write_tile(tmp_path / "good.asc", 0, 0, [[1.0, 2.0], [3.0, 4.0]])
    (tmp_path / "empty.asc").write_text("")

    with pytest.raises(ValueError, match="empty.asc"):
        tiles_in_bounds(tmp_path, Bounds(0, 0, 2, 2))
