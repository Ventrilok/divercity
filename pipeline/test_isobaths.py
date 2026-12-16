from pathlib import Path

import numpy as np
from isobaths import isobath_lines, rank, to_features, write_isobaths_pmtiles
from pmtiles.reader import MmapSource, Reader
from swissbathy import Bounds

LAKE_M = 429.3
BOUNDS = Bounds(2556400, 1199300, 2556500, 1199400)


def sloping_bed() -> np.ndarray:
    """0.95 m above the lake at the west edge, 0.1 m deeper every metre eastwards."""
    return np.tile(LAKE_M + 0.95 - 0.1 * np.arange(100), (100, 1))


def test_rank_marks_every_tenth_and_every_fifth_metre() -> None:
    assert [rank(d) for d in (10, 20, 5, 15, 1, 7)] == [10, 10, 5, 5, 1, 1]


def test_isobath_lines_run_every_metre_from_one_metre_down() -> None:
    lines = isobath_lines(sloping_bed(), BOUNDS, LAKE_M)

    assert sorted({depth for depth, _ in lines}) == list(range(1, 9))
    three_m = [points for depth, points in lines if depth == 3]
    assert len(three_m) == 1
    assert np.allclose(three_m[0][:, 0], BOUNDS.west + 40.0, atol=1e-6)


def test_isobath_lines_stop_at_missing_data() -> None:
    bed = sloping_bed()
    bed[40:60, :] = np.nan

    assert len([p for depth, p in isobath_lines(bed, BOUNDS, LAKE_M) if depth == 3]) == 2


def test_isobath_lines_are_empty_when_nothing_lies_below_the_lake() -> None:
    assert isobath_lines(np.full((5, 5), LAKE_M + 1.0), Bounds(0, 0, 5, 5), LAKE_M) == []


def test_to_features_carry_depth_rank_and_zoom_in_lon_lat_order() -> None:
    line = np.array([[2556760.0, 1199900.0], [2556760.0, 1199910.0]])

    feature = to_features([(5, line)])[0]

    assert feature["properties"] == {"depth": 5, "rank": 5}
    assert feature["tippecanoe"] == {"minzoom": 14}
    lon_deg, lat_deg = feature["geometry"]["coordinates"][0]
    assert 6.86 < lon_deg < 6.88
    assert 46.94 < lat_deg < 46.96


def test_isobath_lines_place_a_bed_deepening_southwards_by_northing() -> None:
    lines = isobath_lines(sloping_bed().T, BOUNDS, LAKE_M)

    three_m = [points for depth, points in lines if depth == 3]
    assert len(three_m) == 1
    assert np.allclose(three_m[0][:, 1], BOUNDS.north - 40.0, atol=1e-6)


def test_to_features_show_ten_metre_lines_from_zoom_10_and_others_later() -> None:
    line = np.array([[2556760.0, 1199900.0], [2556760.0, 1199910.0]])

    features = to_features([(10, line), (5, line), (1, line)])

    assert [f["tippecanoe"]["minzoom"] for f in features] == [10, 14, 15]


def test_isobaths_file_spans_zooms_10_to_16(tmp_path: Path) -> None:
    line = np.array([[2556760.0, 1199900.0], [2557760.0, 1200900.0]])
    output = tmp_path / "isobaths.pmtiles"

    write_isobaths_pmtiles(to_features([(10, line)]), output)

    with output.open("r+b") as file:
        header = Reader(MmapSource(file)).header()
    assert (header["min_zoom"], header["max_zoom"]) == (10, 16)
