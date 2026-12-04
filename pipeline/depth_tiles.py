import numpy as np

from swissbathy import Bounds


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
