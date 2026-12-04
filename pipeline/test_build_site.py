from pathlib import Path

import pytest
from build_site import Options, main, parse_options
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
