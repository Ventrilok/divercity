import numpy as np
from pyproj import Transformer

from swissbathy import Bounds

_LV95_TO_WGS84 = Transformer.from_crs("EPSG:2056", "EPSG:4326", always_xy=True)
_WEB_MERCATOR_TO_LV95 = Transformer.from_crs("EPSG:3857", "EPSG:2056", always_xy=True)


def lv95_to_wgs84(e_m: np.ndarray, n_m: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Convert LV95 easting/northing in metres to (lon_deg, lat_deg)."""
    lon_deg, lat_deg = _LV95_TO_WGS84.transform(e_m, n_m)
    return lon_deg, lat_deg


def web_mercator_to_lv95(x_m: np.ndarray, y_m: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Convert Web Mercator x/y in metres to LV95 (e_m, n_m)."""
    e_m, n_m = _WEB_MERCATOR_TO_LV95.transform(x_m, y_m)
    return e_m, n_m


def bounds_to_lonlat(bounds: Bounds) -> tuple[float, float, float, float]:
    """Return the (west, south, east, north) degrees enclosing the four LV95 corners."""
    e_m = np.array([bounds.west, bounds.east, bounds.west, bounds.east], dtype=float)
    n_m = np.array([bounds.south, bounds.south, bounds.north, bounds.north], dtype=float)
    lon_deg, lat_deg = lv95_to_wgs84(e_m, n_m)
    return float(lon_deg.min()), float(lat_deg.min()), float(lon_deg.max()), float(lat_deg.max())
