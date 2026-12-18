"""Read swissBATHY3D tiles (ESRI ASCII grid, LV95) and turn elevations into depths."""

from dataclasses import dataclass
from pathlib import Path
from typing import TextIO

import numpy as np

HEADER_LINES = 6
ATTRIBUTION = "Source : Office fédéral de topographie swisstopo"


@dataclass(frozen=True)
class Bounds:
    """A rectangle in LV95 metres. All four values are whole metres."""

    west: int
    south: int
    east: int
    north: int

    def shape(self, cell_m: int) -> tuple[int, int]:
        return (self.north - self.south) // cell_m, (self.east - self.west) // cell_m


@dataclass(frozen=True)
class Tile:
    """One tile: elevations in metres, row 0 at the north edge, NaN where there is no data."""

    bounds: Bounds
    elevation_m: np.ndarray


def cell_size_m(grid: np.ndarray, bounds: Bounds) -> int:
    """Side of the square cells of a grid that fills the bounds."""
    return (bounds.east - bounds.west) // grid.shape[1]


def _parse_header(file: TextIO) -> dict[str, float]:
    header = {}
    for _ in range(HEADER_LINES):
        key, value = file.readline().split()
        header[key.lower()] = float(value)
    return header


def _read_header(file: TextIO, path: Path) -> tuple[dict[str, float], Bounds]:
    try:
        header = _parse_header(file)
    except ValueError as error:
        raise ValueError(f"{path}: cannot read the tile header ({error})") from error
    if header["cellsize"] < 1 or header["cellsize"] % 1 != 0:
        raise ValueError(f"{path}: expected cells of whole metres, got {header['cellsize']}")
    cell_m = int(header["cellsize"])
    west, south = int(header["xllcorner"]), int(header["yllcorner"])
    rows, columns = int(header["nrows"]), int(header["ncols"])
    return header, Bounds(west, south, west + columns * cell_m, south + rows * cell_m)


def read_bounds(path: Path) -> Bounds:
    """Read only the header of a tile, to know where it lies without loading its grid."""
    with path.open() as file:
        return _read_header(file, path)[1]


def tiles_in_bounds(folder: Path, bounds: Bounds) -> list[Path]:
    """Tiles of the folder that share some area with the bounds, judged by header, sorted by name."""
    selected = []
    for path in sorted(folder.glob("*.asc")):
        tile = read_bounds(path)
        if tile.west < bounds.east and tile.east > bounds.west and tile.south < bounds.north and tile.north > bounds.south:
            selected.append(path)
    return selected


def read_tile(path: Path) -> Tile:
    """Read one tile. Tiles are not all 1000 x 1000 cells, so the header is always trusted."""
    with path.open() as file:
        header, bounds = _read_header(file, path)
        elevation_m = np.loadtxt(file, dtype=np.float32, ndmin=2)

    elevation_m[elevation_m == header["nodata_value"]] = np.nan
    return Tile(bounds, elevation_m)


def covering_bounds(tiles: list[Tile]) -> Bounds:
    """The smallest rectangle that holds every tile."""
    return Bounds(
        min(tile.bounds.west for tile in tiles),
        min(tile.bounds.south for tile in tiles),
        max(tile.bounds.east for tile in tiles),
        max(tile.bounds.north for tile in tiles),
    )


def mosaic(tiles: list[Tile], bounds: Bounds) -> np.ndarray:
    """Assemble the part of the tiles that falls inside the bounds into one elevation grid, at the tiles' cell size."""
    cell_m = cell_size_m(tiles[0].elevation_m, tiles[0].bounds)
    grid = np.full(bounds.shape(cell_m), np.nan, dtype=np.float32)
    sides_m = (bounds.east - bounds.west, bounds.north - bounds.south)
    for tile in tiles:
        offsets_m = (tile.bounds.west - bounds.west, tile.bounds.north - bounds.north, *sides_m)
        if cell_size_m(tile.elevation_m, tile.bounds) != cell_m or any(offset_m % cell_m for offset_m in offsets_m):
            raise ValueError(f"{tile.bounds}: the tiles and the bounds do not share one {cell_m} m grid")
        west = max(tile.bounds.west, bounds.west)
        east = min(tile.bounds.east, bounds.east)
        south = max(tile.bounds.south, bounds.south)
        north = min(tile.bounds.north, bounds.north)
        if west >= east or south >= north:
            continue
        source = tile.elevation_m[
            (tile.bounds.north - north) // cell_m : (tile.bounds.north - south) // cell_m,
            (west - tile.bounds.west) // cell_m : (east - tile.bounds.west) // cell_m,
        ]
        grid[
            (bounds.north - north) // cell_m : (bounds.north - south) // cell_m,
            (west - bounds.west) // cell_m : (east - bounds.west) // cell_m,
        ] = source
    return grid


def to_depth(elevation_m: np.ndarray, lake_level_m: float) -> np.ndarray:
    """Depth below the lake's reference level. Cells at or above the level are land: NaN."""
    depth_m = lake_level_m - elevation_m
    depth_m[depth_m <= 0] = np.nan
    return depth_m
