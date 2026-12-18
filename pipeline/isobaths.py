"""Trace depth contour lines (isobaths) and turn them into GeoJSON features."""

import json
import math
import subprocess
from pathlib import Path

import numpy as np
from contourpy import LineType, contour_generator
from coords import lv95_to_wgs84
from swissbathy import ATTRIBUTION, Bounds, cell_size_m

# Depth rank -> first zoom at which the line is drawn.
MIN_ZOOM_BY_RANK = {10: 10, 5: 14, 1: 15}
COORDINATE_DECIMALS = 7
MIN_ZOOM = 10
MAX_ZOOM = 16


def rank(depth_m: int) -> int:
    if depth_m % 10 == 0:
        return 10
    if depth_m % 5 == 0:
        return 5
    return 1


def isobath_lines(
    elevation_m: np.ndarray, bounds: Bounds, lake_level_m: float
) -> list[tuple[int, np.ndarray]]:
    """Contour every whole metre below the lake level, as (depth_m, [[e_m, n_m], ...]) lines.

    Cells without data are masked, so lines end at the edge of missing data.
    """
    lowest_m = np.nanmin(elevation_m) if not np.isnan(elevation_m).all() else lake_level_m
    max_depth_m = math.floor(lake_level_m - lowest_m)
    if max_depth_m < 1:
        return []

    rows, columns = elevation_m.shape
    cell_m = cell_size_m(elevation_m, bounds)
    easting_m = bounds.west + (np.arange(columns) + 0.5) * cell_m
    northing_m = bounds.north - (np.arange(rows) + 0.5) * cell_m
    generator = contour_generator(
        x=easting_m,
        y=northing_m,
        z=np.ma.masked_invalid(elevation_m),
        line_type=LineType.Separate,
    )
    return [
        (depth_m, np.asarray(points))
        for depth_m in range(1, max_depth_m + 1)
        for points in generator.lines(lake_level_m - depth_m)
    ]


def to_features(lines: list[tuple[int, np.ndarray]]) -> list[dict]:
    """GeoJSON LineStrings in lon/lat, with the tippecanoe member that sets the first zoom."""
    features = []
    for depth_m, points in lines:
        lon_deg, lat_deg = lv95_to_wgs84(points[:, 0], points[:, 1])
        coordinates = np.round(np.column_stack([lon_deg, lat_deg]), COORDINATE_DECIMALS)
        line_rank = rank(depth_m)
        features.append(
            {
                "type": "Feature",
                "properties": {"depth": depth_m, "rank": line_rank},
                "tippecanoe": {"minzoom": MIN_ZOOM_BY_RANK[line_rank]},
                "geometry": {"type": "LineString", "coordinates": coordinates.tolist()},
            }
        )
    return features


def write_isobaths_pmtiles(features: list[dict], output: Path) -> None:
    """Run tippecanoe on the features and write the vector tiles to output."""
    output.parent.mkdir(parents=True, exist_ok=True)
    collection = {"type": "FeatureCollection", "features": features}
    subprocess.run(
        [
            "tippecanoe",
            f"--output={output.name}",
            "--force",
            "--layer=isobaths",
            f"--minimum-zoom={MIN_ZOOM}",
            f"--maximum-zoom={MAX_ZOOM}",
            "--no-feature-limit",
            "--no-tile-size-limit",
            f"--attribution={ATTRIBUTION}",
        ],
        input=json.dumps(collection),
        text=True,
        check=True,
        # Run in the output folder so tippecanoe's metadata holds a bare file name, not a local path.
        cwd=output.parent,
    )
