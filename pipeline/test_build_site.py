from pathlib import Path

import numpy as np
import pytest
from build_site import Options, isobath_lines_in_blocks, load_elevation, main, parse_options
from isobaths import isobath_lines
from swissbathy import Bounds
from test_swissbathy import write_tile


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


def test_main_stops_when_no_cell_is_one_metre_deep(tmp_path: Path) -> None:
    write_tile(tmp_path / "tile.asc", 0, 0, [[429.0] * 8 for _ in range(8)])

    with pytest.raises(SystemExit, match="1 m or more below the lake level"):
        main(args(str(tmp_path), ["0", "0", "8", "8"], str(tmp_path / "out")))
    assert not (tmp_path / "out").exists()


def test_load_elevation_keeps_two_metre_cells(tmp_path: Path) -> None:
    write_tile(tmp_path / "tile.asc", 0, 0, [[1, 2], [3, 4]], cell_m=2)

    assert load_elevation([tmp_path / "tile.asc"], Bounds(0, 0, 4, 4)).tolist() == [[1, 2], [3, 4]]


def test_load_elevation_resamples_three_metre_cells_to_two_across_tiles(tmp_path: Path) -> None:
    # A plane, 400 + easting / 10 + northing / 100, cut in two tiles whose corners are off the bounds.
    def plane_tile(name: str, west: int, columns: int) -> Path:
        eastings_m = west + 3 * np.arange(columns) + 1.5
        rows = [[400 + e_m / 10 + n_m / 100 for e_m in eastings_m] for n_m in 3 * np.arange(8)[::-1] - 0.5]
        return write_tile(tmp_path / name, west, -2, rows, cell_m=3)

    grid = load_elevation([plane_tile("a.asc", -2, 4), plane_tile("b.asc", 10, 4)], Bounds(0, 0, 20, 20))

    eastings_m = 2 * np.arange(10) + 1.0
    expected_m = 400 + eastings_m / 10 + eastings_m[::-1, None] / 100
    assert np.allclose(grid, expected_m, atol=1e-3)


@pytest.mark.parametrize("cell_m", [1, 2])
@pytest.mark.parametrize("shape", [(60, 60), (17, 20)])
def test_block_isobaths_match_whole_grid(shape: tuple[int, int], cell_m: int) -> None:
    rows, columns = np.indices(shape)
    bowl_m = 429.3 - 9.0 + 0.01 * ((rows - shape[0] / 2) ** 2 + (columns - shape[1] / 2) ** 2)
    bounds = Bounds(0, 0, shape[1] * cell_m, shape[0] * cell_m)

    def length_by_depth_m(lines: list[tuple[int, np.ndarray]]) -> dict[int, float]:
        lengths: dict[int, float] = {}
        for depth_m, points in lines:
            lengths[depth_m] = lengths.get(depth_m, 0.0) + float(np.hypot(*np.diff(points, axis=0).T).sum())
        return lengths

    whole = length_by_depth_m(isobath_lines(bowl_m, bounds, 429.3))
    blocks = length_by_depth_m(isobath_lines_in_blocks(bowl_m, bounds, 429.3, 16))

    assert blocks.keys() == whole.keys()
    for depth_m, length_m in whole.items():
        assert blocks[depth_m] == pytest.approx(length_m, abs=1e-6)
