"""Read swissBATHY3D tiles (ESRI ASCII grid, LV95) and turn elevations into depths.

Starting point for step 1 of the plan. Contours and PMTiles generation come next.
"""

from dataclasses import dataclass
from pathlib import Path

import numpy as np

HEADER_LINES = 6


@dataclass(frozen=True)
class Bounds:
    """A rectangle in LV95 metres. All four values are whole metres."""

    west: int
    south: int
    east: int
    north: int

    @property
    def shape(self) -> tuple[int, int]:
        return self.north - self.south, self.east - self.west


@dataclass(frozen=True)
class Tile:
    """One tile: elevations in metres, row 0 at the north edge, NaN where there is no data."""

    bounds: Bounds
    elevation_m: np.ndarray


def read_tile(path: Path) -> Tile:
    """Read one tile. Tiles are not all 1000 x 1000 cells, so the header is always trusted."""
    with path.open() as file:
        header = {}
        for _ in range(HEADER_LINES):
            key, value = file.readline().split()
            header[key.lower()] = float(value)
        if header["cellsize"] != 1:
            raise ValueError(f"{path.name}: expected 1 m cells, got {header['cellsize']}")
        elevation_m = np.loadtxt(file, dtype=np.float32, ndmin=2)

    elevation_m[elevation_m == header["nodata_value"]] = np.nan
    west, south = int(header["xllcorner"]), int(header["yllcorner"])
    rows, columns = int(header["nrows"]), int(header["ncols"])
    return Tile(Bounds(west, south, west + columns, south + rows), elevation_m)


def mosaic(tiles: list[Tile], bounds: Bounds) -> np.ndarray:
    """Assemble the part of the tiles that falls inside the bounds into one elevation grid."""
    grid = np.full(bounds.shape, np.nan, dtype=np.float32)
    for tile in tiles:
        west = max(tile.bounds.west, bounds.west)
        east = min(tile.bounds.east, bounds.east)
        south = max(tile.bounds.south, bounds.south)
        north = min(tile.bounds.north, bounds.north)
        if west >= east or south >= north:
            continue
        source = tile.elevation_m[
            tile.bounds.north - north : tile.bounds.north - south,
            west - tile.bounds.west : east - tile.bounds.west,
        ]
        grid[bounds.north - north : bounds.north - south, west - bounds.west : east - bounds.west] = source
    return grid


def to_depth(elevation_m: np.ndarray, lake_level_m: float) -> np.ndarray:
    """Depth below the lake's reference level. Cells at or above the level are land: NaN."""
    depth_m = lake_level_m - elevation_m
    depth_m[depth_m <= 0] = np.nan
    return depth_m
