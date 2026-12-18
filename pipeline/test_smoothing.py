import numpy as np

from smoothing import smooth, smooth_in_blocks


def test_smooth_leaves_a_plane_unchanged_away_from_the_edges() -> None:
    grid = np.tile(400.0 - 0.5 * np.arange(20), (20, 1))

    assert np.allclose(smooth(grid, sigma_cells=1.0)[3:-3, 3:-3], grid[3:-3, 3:-3], atol=1e-4)


def test_smooth_keeps_missing_cells_missing() -> None:
    grid = np.full((9, 9), 400.0)
    grid[4, 4] = np.nan

    smoothed = smooth(grid, sigma_cells=1.0)

    assert np.isnan(smoothed[4, 4])
    assert np.isfinite(smoothed).sum() == 80


def test_smooth_does_not_pull_cells_next_to_a_hole_towards_zero() -> None:
    grid = np.full((9, 9), 400.0)
    grid[4, 4] = np.nan

    neighbours = smooth(grid, sigma_cells=1.0)[3:6, 3:6]

    assert np.allclose(neighbours[np.isfinite(neighbours)], 400.0, atol=1e-4)


def test_smooth_in_blocks_matches_whole_grid() -> None:
    rng = np.random.default_rng(0)
    grid = rng.normal(400.0, 5.0, (50, 70))
    grid[rng.random(grid.shape) < 0.1] = np.nan

    np.testing.assert_allclose(smooth_in_blocks(grid, 1.0, 16), smooth(grid, 1.0), rtol=1e-6, equal_nan=True)
