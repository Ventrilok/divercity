"""Write the depth tiles: terrain-RGB PNG web tiles holding the height relative to the lake level."""

import io
from pathlib import Path

import numpy as np
from coords import bounds_to_lonlat, web_mercator_to_lv95
from PIL import Image
from pmtiles.tile import Compression, TileType, zxy_to_tileid
from pmtiles.writer import Writer
from swissbathy import ATTRIBUTION, Bounds, to_depth
from terrain_rgb import encode
from web_tiles import pixel_centers, tiles_covering

MIN_ZOOM = 12
MAX_ZOOM = 16
CENTER_ZOOM = 14
E7 = 10_000_000


def sample_bilinear(
    grid_m: np.ndarray, bounds: Bounds, e_m: np.ndarray, n_m: np.ndarray
) -> np.ndarray:
    """Interpolate the grid at LV95 points; NaN outside the cell centres or next to a missing cell.

    Cell (r, c) is centred at (west + c + 0.5, north - r - 0.5).
    """
    row_count, col_count = grid_m.shape
    col = e_m - bounds.west - 0.5
    row = bounds.north - n_m - 0.5
    inside = (col >= 0) & (col <= col_count - 1) & (row >= 0) & (row <= row_count - 1)
    # Outside points are parked on cell (0, 0) so indexing stays valid; they are masked at the end.
    col = np.where(inside, col, 0.0)
    row = np.where(inside, row, 0.0)
    # Clamping the lower neighbour keeps the upper one in the grid for points on the last row or column.
    col0 = np.minimum(np.floor(col).astype(int), col_count - 2)
    row0 = np.minimum(np.floor(row).astype(int), row_count - 2)
    fx, fy = col - col0, row - row0
    top = grid_m[row0, col0] * (1 - fx) + grid_m[row0, col0 + 1] * fx
    bottom = grid_m[row0 + 1, col0] * (1 - fx) + grid_m[row0 + 1, col0 + 1] * fx
    return np.where(inside, top * (1 - fy) + bottom * fy, np.nan)


def _tile_png(
    elevation_m: np.ndarray, bounds: Bounds, lake_level_m: float, zoom: int, x: int, y: int
) -> bytes:
    e_m, n_m = web_mercator_to_lv95(*pixel_centers(zoom, x, y))
    depth_m = to_depth(sample_bilinear(elevation_m, bounds, e_m, n_m), lake_level_m)
    buffer = io.BytesIO()
    Image.fromarray(encode(-depth_m)).save(buffer, format="PNG")
    return buffer.getvalue()


def _header(bounds: Bounds) -> dict:
    west_deg, south_deg, east_deg, north_deg = bounds_to_lonlat(bounds)
    return {
        "version": 3,
        "tile_type": TileType.PNG,
        "tile_compression": Compression.NONE,
        "min_lon_e7": round(west_deg * E7),
        "min_lat_e7": round(south_deg * E7),
        "max_lon_e7": round(east_deg * E7),
        "max_lat_e7": round(north_deg * E7),
        "center_zoom": CENTER_ZOOM,
        "center_lon_e7": round((west_deg + east_deg) / 2 * E7),
        "center_lat_e7": round((south_deg + north_deg) / 2 * E7),
    }


def write_depth_pmtiles(
    elevation_m: np.ndarray, bounds: Bounds, lake_level_m: float, output: Path
) -> None:
    """Write the raw (unsmoothed) depth as terrain-RGB PNG tiles, zooms 12 to 16; no depth reads as 0 m."""
    output.parent.mkdir(parents=True, exist_ok=True)
    lonlat_bounds = bounds_to_lonlat(bounds)
    with output.open("wb") as file:
        writer = Writer(file)
        for zoom in range(MIN_ZOOM, MAX_ZOOM + 1):
            tiles = sorted(tiles_covering(lonlat_bounds, zoom), key=lambda t: zxy_to_tileid(zoom, *t))
            for x, y in tiles:
                png = _tile_png(elevation_m, bounds, lake_level_m, zoom, x, y)
                writer.write_tile(zxy_to_tileid(zoom, x, y), png)
        writer.finalize(_header(bounds), {"attribution": ATTRIBUTION})
