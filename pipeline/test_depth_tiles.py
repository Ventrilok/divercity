import numpy as np

from depth_tiles import sample_bilinear
from swissbathy import Bounds

BOUNDS = Bounds(100, 200, 104, 203)


def plane() -> np.ndarray:
    e_m = 100.5 + np.arange(4)
    n_m = 202.5 - np.arange(3)
    return 2.0 * e_m[np.newaxis, :] + 3.0 * n_m[:, np.newaxis]


def test_sample_bilinear_is_exact_on_a_plane() -> None:
    e_m, n_m = np.array([101.2, 102.9]), np.array([201.7, 200.6])

    assert np.allclose(sample_bilinear(plane(), BOUNDS, e_m, n_m), 2.0 * e_m + 3.0 * n_m)


def test_sample_bilinear_has_no_value_outside_the_cell_centres() -> None:
    assert np.isnan(sample_bilinear(plane(), BOUNDS, np.array([100.2]), np.array([201.0]))[0])


def test_sample_bilinear_has_no_value_next_to_a_missing_cell() -> None:
    grid = plane()
    grid[1, 1] = np.nan

    assert np.isnan(sample_bilinear(grid, BOUNDS, np.array([101.0]), np.array([201.0]))[0])
