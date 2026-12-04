import pytest

from web_tiles import TILE_SIZE_PX, pixel_centers, tiles_covering

HALF_WORLD_M = 20037508.342789244


def test_tiles_covering_splits_the_world_by_quadrant() -> None:
    assert tiles_covering((-180.0, -85.0, 180.0, 85.0), 0) == [(0, 0)]
    assert tiles_covering((10.0, 10.0, 20.0, 20.0), 1) == [(1, 0)]
    assert sorted(tiles_covering((-1.0, -1.0, 1.0, 1.0), 1)) == [(0, 0), (0, 1), (1, 0), (1, 1)]


def test_pixel_centers_start_half_a_pixel_inside_the_north_west_corner() -> None:
    x_m, y_m = pixel_centers(0, 0, 0)
    half_pixel_m = HALF_WORLD_M / TILE_SIZE_PX

    assert x_m.shape == (512, 512)
    assert x_m[0, 0] == pytest.approx(-HALF_WORLD_M + half_pixel_m)
    assert y_m[0, 0] == pytest.approx(HALF_WORLD_M - half_pixel_m)
    assert x_m[0, 1] > x_m[0, 0] and y_m[1, 0] < y_m[0, 0]
