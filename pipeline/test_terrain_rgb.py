import numpy as np
import pytest

from terrain_rgb import decode, encode


def test_encode_follows_the_mapbox_terrain_rgb_formula() -> None:
    assert encode(np.array([0.0])).tolist() == [[1, 134, 160]]
    assert encode(np.array([-128.1])).tolist() == [[1, 129, 159]]


def test_heights_read_back_to_the_nearest_ten_centimetres() -> None:
    assert decode(encode(np.array([-12.34])))[0] == pytest.approx(-12.3)


def test_missing_heights_read_back_as_no_depth() -> None:
    assert decode(encode(np.array([np.nan])))[0] == 0.0
