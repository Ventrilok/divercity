"""Build the isobath and depth tiles of one site from swissBATHY3D tiles."""

import argparse
import sys
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from depth_tiles import sample_bilinear, write_depth_pmtiles
from isobaths import isobath_lines, to_features, write_isobaths_pmtiles
from smoothing import smooth_in_blocks
from swissbathy import Bounds, cell_size_m, covering_bounds, mosaic, read_tile, tiles_in_bounds, to_depth

SMOOTHING_SIGMA_M = 1.0
BLOCK_CELLS = 2000
# Coarser surveys (Lake Constance: 3 m) are resampled to this size.
MAX_CELL_M = 2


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


def resample(grid_m: np.ndarray, grid_bounds: Bounds, bounds: Bounds, cell_m: int) -> np.ndarray:
    """Interpolate the grid on new cells that fill the bounds, a band of rows at a time to spare memory."""
    rows, columns = bounds.shape(cell_m)
    easting_m = bounds.west + (np.arange(columns) + 0.5) * cell_m
    northing_m = bounds.north - (np.arange(rows) + 0.5) * cell_m
    resampled_m = np.empty((rows, columns), dtype=np.float32)
    for top in range(0, rows, BLOCK_CELLS):
        band = slice(top, top + BLOCK_CELLS)
        resampled_m[band] = sample_bilinear(grid_m, grid_bounds, *np.meshgrid(easting_m, northing_m[band]))
    return resampled_m


def load_elevation(paths: list[Path], bounds: Bounds) -> np.ndarray:
    """Elevations within the bounds, at the tiles' own cell size up to MAX_CELL_M."""
    tiles = [read_tile(path) for path in paths]
    if cell_size_m(tiles[0].elevation_m, tiles[0].bounds) <= MAX_CELL_M:
        return mosaic(tiles, bounds)
    # Coarse cells need not line up with the bounds: assemble them on their own grid first.
    survey_bounds = covering_bounds(tiles)
    return resample(mosaic(tiles, survey_bounds), survey_bounds, bounds, MAX_CELL_M)


def isobath_lines_in_blocks(
    smoothed_m: np.ndarray, bounds: Bounds, lake_level_m: float, block_cells: int
) -> list[tuple[int, np.ndarray]]:
    """isobath_lines() block by block; each block reaches one cell east and south so lines meet at its edges."""
    rows, columns = smoothed_m.shape
    cell_m = cell_size_m(smoothed_m, bounds)
    lines: list[tuple[int, np.ndarray]] = []
    # Stop one short: a last row or column would be a block of one line, already covered by the overlap.
    for top in range(0, rows - 1, block_cells):
        for left in range(0, columns - 1, block_cells):
            bottom, right = min(top + block_cells + 1, rows), min(left + block_cells + 1, columns)
            block_bounds = Bounds(
                bounds.west + left * cell_m, bounds.north - bottom * cell_m,
                bounds.west + right * cell_m, bounds.north - top * cell_m,
            )
            lines += isobath_lines(smoothed_m[top:bottom, left:right], block_bounds, lake_level_m)
    return lines


def main(argv: list[str] | None = None) -> None:
    options = parse_options(argv if argv is not None else sys.argv[1:])
    paths = tiles_in_bounds(options.tiles_dir, options.bounds)
    if not paths:
        raise SystemExit(f"No swissBATHY3D tile intersects the bounds in {options.tiles_dir}")
    elevation_m = load_elevation(paths, options.bounds)
    if np.isnan(to_depth(elevation_m, options.lake_level_m)).all():
        raise SystemExit("No lake bed below the lake level within the bounds")
    sigma_cells = SMOOTHING_SIGMA_M / cell_size_m(elevation_m, options.bounds)
    smoothed_m = smooth_in_blocks(elevation_m, sigma_cells, BLOCK_CELLS)
    lines = isobath_lines_in_blocks(smoothed_m, options.bounds, options.lake_level_m, BLOCK_CELLS)
    if not lines:
        raise SystemExit("No lake bed 1 m or more below the lake level within the bounds")
    write_isobaths_pmtiles(to_features(lines), options.out_dir / "isobaths.pmtiles")
    write_depth_pmtiles(elevation_m, options.bounds, options.lake_level_m, options.out_dir / "depth.pmtiles")


if __name__ == "__main__":
    main()
