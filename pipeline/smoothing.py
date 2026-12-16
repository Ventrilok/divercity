import math

import numpy as np


def _gaussian_kernel(sigma_m: float) -> np.ndarray:
    radius_m = math.ceil(3 * sigma_m)
    offsets_m = np.arange(-radius_m, radius_m + 1)
    kernel = np.exp(-0.5 * (offsets_m / sigma_m) ** 2)
    return kernel / kernel.sum()


def _convolve_axis(grid: np.ndarray, kernel: np.ndarray, axis: int) -> np.ndarray:
    # Zero padding at the edges, so the output keeps the input shape. Slicing the full convolution keeps that
    # shape even when a line is shorter than the kernel, which mode="same" does not.
    radius = len(kernel) // 2
    return np.apply_along_axis(lambda line: np.convolve(line, kernel)[radius : radius + len(line)], axis, grid)


def _blur(grid: np.ndarray, kernel: np.ndarray) -> np.ndarray:
    return _convolve_axis(_convolve_axis(grid, kernel, 0), kernel, 1)


def smooth(grid_m: np.ndarray, sigma_m: float) -> np.ndarray:
    """Gaussian smoothing of an elevation grid with 1 m cells; NaN cells stay NaN and are ignored."""
    kernel = _gaussian_kernel(sigma_m)
    valid = np.isfinite(grid_m)
    weighted_sum = _blur(np.where(valid, grid_m, 0.0).astype(np.float64), kernel)
    weight = _blur(valid.astype(np.float64), kernel)
    smoothed = np.full(grid_m.shape, np.nan)
    np.divide(weighted_sum, weight, out=smoothed, where=valid)
    return smoothed


def smooth_in_blocks(grid_m: np.ndarray, sigma_m: float, block_cells: int) -> np.ndarray:
    """Same result as smooth(), computed block by block so the float64 work stays small."""
    margin = math.ceil(3 * sigma_m)  # the kernel radius: cells farther away do not change a block's core
    rows, columns = grid_m.shape
    smoothed = np.empty(grid_m.shape, dtype=np.float32)
    for top in range(0, rows, block_cells):
        for left in range(0, columns, block_cells):
            bottom, right = min(top + block_cells, rows), min(left + block_cells, columns)
            view_top, view_left = max(top - margin, 0), max(left - margin, 0)
            view = grid_m[view_top : min(bottom + margin, rows), view_left : min(right + margin, columns)]
            smoothed[top:bottom, left:right] = smooth(view, sigma_m)[
                top - view_top : bottom - view_top, left - view_left : right - view_left
            ]
    return smoothed
