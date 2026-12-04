import numpy as np

from smoothing import smooth


def test_smooth_leaves_a_plane_unchanged_away_from_the_edges() -> None:
    grid = np.tile(400.0 - 0.5 * np.arange(20), (20, 1))

    assert np.allclose(smooth(grid, sigma_m=1.0)[3:-3, 3:-3], grid[3:-3, 3:-3], atol=1e-4)


def test_smooth_keeps_missing_cells_missing() -> None:
    grid = np.full((9, 9), 400.0)
    grid[4, 4] = np.nan

    smoothed = smooth(grid, sigma_m=1.0)

    assert np.isnan(smoothed[4, 4])
    assert np.isfinite(smoothed).sum() == 80


def test_smooth_does_not_pull_cells_next_to_a_hole_towards_zero() -> None:
    grid = np.full((9, 9), 400.0)
    grid[4, 4] = np.nan

    neighbours = smooth(grid, sigma_m=1.0)[3:6, 3:6]

    assert np.allclose(neighbours[np.isfinite(neighbours)], 400.0, atol=1e-4)
