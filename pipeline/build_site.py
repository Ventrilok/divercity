"""Build the isobath and depth tiles of one site from swissBATHY3D tiles."""

import argparse
import sys
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from depth_tiles import write_depth_pmtiles
from isobaths import isobath_lines, to_features, write_isobaths_pmtiles
from smoothing import smooth_in_blocks
from swissbathy import Bounds, mosaic, read_tile, tiles_in_bounds, to_depth

SMOOTHING_SIGMA_M = 1.0
BLOCK_CELLS = 2000


@dataclass(frozen=True)
class Options:
    tiles_dir: Path
    bounds: Bounds
    lake_level_m: float
    out_dir: Path


def parse_options(argv: list[str]) -> Options:
    parser = argparse.ArgumentParser(description="Build the isobath and depth tiles of a site.")
    parser.add_argument("--tiles", type=Path, required=True, help="folder of swissBATHY3D .asc tiles")
    parser.add_argument(
        "--bounds", type=int, nargs=4, required=True, metavar=("WEST", "SOUTH", "EAST", "NORTH"),
        help="LV95 bounds in whole metres",
    )
    parser.add_argument("--lake-level", type=float, required=True, help="lake reference level, m")
    parser.add_argument("--out", type=Path, required=True, help="output folder")
    parsed = parser.parse_args(argv)
    west, south, east, north = parsed.bounds
    if west >= east or south >= north:
        parser.error("--bounds must be WEST SOUTH EAST NORTH with west < east and south < north")
    return Options(parsed.tiles, Bounds(west, south, east, north), parsed.lake_level, parsed.out)


def isobath_lines_in_blocks(
    smoothed_m: np.ndarray, bounds: Bounds, lake_level_m: float, block_cells: int
) -> list[tuple[int, np.ndarray]]:
    """isobath_lines() block by block; each block reaches one cell east and south so lines meet at its edges."""
    rows, columns = smoothed_m.shape
    lines: list[tuple[int, np.ndarray]] = []
    # Stop one short: a last row or column would be a block of one line, already covered by the overlap.
    for top in range(0, rows - 1, block_cells):
        for left in range(0, columns - 1, block_cells):
            bottom, right = min(top + block_cells + 1, rows), min(left + block_cells + 1, columns)
            block_bounds = Bounds(
                bounds.west + left, bounds.north - bottom, bounds.west + right, bounds.north - top
            )
            lines += isobath_lines(smoothed_m[top:bottom, left:right], block_bounds, lake_level_m)
    return lines


def main(argv: list[str] | None = None) -> None:
    options = parse_options(argv if argv is not None else sys.argv[1:])
    paths = tiles_in_bounds(options.tiles_dir, options.bounds)
    if not paths:
        raise SystemExit(f"No swissBATHY3D tile intersects the bounds in {options.tiles_dir}")
    elevation_m = mosaic([read_tile(path) for path in paths], options.bounds)
    if np.isnan(to_depth(elevation_m, options.lake_level_m)).all():
        raise SystemExit("No lake bed below the lake level within the bounds")
    smoothed_m = smooth_in_blocks(elevation_m, SMOOTHING_SIGMA_M, BLOCK_CELLS)
    lines = isobath_lines_in_blocks(smoothed_m, options.bounds, options.lake_level_m, BLOCK_CELLS)
    if not lines:
        raise SystemExit("No lake bed 1 m or more below the lake level within the bounds")
    write_isobaths_pmtiles(to_features(lines), options.out_dir / "isobaths.pmtiles")
    write_depth_pmtiles(elevation_m, options.bounds, options.lake_level_m, options.out_dir / "depth.pmtiles")


if __name__ == "__main__":
    main()
