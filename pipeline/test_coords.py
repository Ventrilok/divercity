import numpy as np

from coords import lv95_to_wgs84


def test_lv95_origin_is_the_bern_observatory() -> None:
    lon_deg, lat_deg = lv95_to_wgs84(np.array([2_600_000.0]), np.array([1_200_000.0]))

    assert abs(lon_deg[0] - 7.43864) < 2e-5
    assert abs(lat_deg[0] - 46.95108) < 2e-5
