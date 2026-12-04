import numpy as np

from coords import bounds_to_lonlat, lv95_to_wgs84, web_mercator_to_lv95
from swissbathy import Bounds


def test_lv95_origin_is_the_bern_observatory() -> None:
    lon_deg, lat_deg = lv95_to_wgs84(np.array([2_600_000.0]), np.array([1_200_000.0]))

    assert abs(lon_deg[0] - 7.43864) < 2e-5
    assert abs(lat_deg[0] - 46.95108) < 2e-5


def test_web_mercator_and_lv95_agree_at_boudry() -> None:
    lon_deg, lat_deg = lv95_to_wgs84(np.array([2556760.0]), np.array([1199900.0]))
    x_m = np.radians(lon_deg) * 6378137.0
    y_m = np.log(np.tan(np.pi / 4 + np.radians(lat_deg) / 2)) * 6378137.0

    e_m, n_m = web_mercator_to_lv95(x_m, y_m)

    assert abs(e_m[0] - 2556760.0) < 0.01
    assert abs(n_m[0] - 1199900.0) < 0.01


def test_bounds_to_lonlat_encloses_boudry() -> None:
    west, south, east, north = bounds_to_lonlat(Bounds(2556400, 1199300, 2557600, 1201300))

    assert 6.86 < west < east < 6.89
    assert 46.94 < south < north < 46.97
