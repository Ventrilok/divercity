import math

import numpy as np

TILE_SIZE_PX = 512
_HALF_WORLD_M = 20037508.342789244


def _tile_index(lon_deg: float, lat_deg: float, zoom: int) -> tuple[int, int]:
    tiles_per_side = 2**zoom
    x = math.floor((lon_deg + 180.0) / 360.0 * tiles_per_side)
    mercator_y = math.asinh(math.tan(math.radians(lat_deg)))
    y = math.floor((1.0 - mercator_y / math.pi) / 2.0 * tiles_per_side)
    return min(max(x, 0), tiles_per_side - 1), min(max(y, 0), tiles_per_side - 1)


def tiles_covering(
    lonlat_bounds: tuple[float, float, float, float], zoom: int
) -> list[tuple[int, int]]:
    """List the XYZ tiles (y = 0 at the north) covering (west, south, east, north) degrees."""
    west_deg, south_deg, east_deg, north_deg = lonlat_bounds
    x_min, y_min = _tile_index(west_deg, north_deg, zoom)
    x_max, y_max = _tile_index(east_deg, south_deg, zoom)
    return [(x, y) for x in range(x_min, x_max + 1) for y in range(y_min, y_max + 1)]


def pixel_centers(zoom: int, x: int, y: int) -> tuple[np.ndarray, np.ndarray]:
    """Web Mercator metres of every pixel centre of a tile, row 0 at the north."""
    resolution_m = 2 * _HALF_WORLD_M / (TILE_SIZE_PX * 2**zoom)
    columns = np.arange(TILE_SIZE_PX)
    rows = np.arange(TILE_SIZE_PX)
    x_m = -_HALF_WORLD_M + (x * TILE_SIZE_PX + columns + 0.5) * resolution_m
    y_m = _HALF_WORLD_M - (y * TILE_SIZE_PX + rows + 0.5) * resolution_m
    return np.meshgrid(x_m, y_m)
