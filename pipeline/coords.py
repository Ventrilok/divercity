import numpy as np
from pyproj import Transformer

_LV95_TO_WGS84 = Transformer.from_crs("EPSG:2056", "EPSG:4326", always_xy=True)


def lv95_to_wgs84(e_m: np.ndarray, n_m: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Convert LV95 easting/northing in metres to (lon_deg, lat_deg)."""
    lon_deg, lat_deg = _LV95_TO_WGS84.transform(e_m, n_m)
    return lon_deg, lat_deg
