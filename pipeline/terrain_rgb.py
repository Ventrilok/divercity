import numpy as np

# Heights are stored in tenths of a metre, offset so that 0 m is 100000
# and no real depth falls below zero in the 24-bit value.
TENTHS_OFFSET = 100000


def encode(height_m: np.ndarray) -> np.ndarray:
    # Missing heights become 0 m, which the website reads as "no depth".
    heights_m = np.where(np.isnan(height_m), 0.0, height_m)
    value = np.rint(heights_m * 10).astype(np.int64) + TENTHS_OFFSET
    rgb = np.stack([value // 65536, (value // 256) % 256, value % 256], axis=-1)
    return rgb.astype(np.uint8)


# The website reads a depth pixel the same way, with the Mapbox formula
# h = -10000 + (R * 65536 + G * 256 + B) * 0.1, which this function mirrors.
def decode(rgb: np.ndarray) -> np.ndarray:
    channels = rgb.astype(np.int64)
    value = channels[..., 0] * 65536 + channels[..., 1] * 256 + channels[..., 2]
    return (value - TENTHS_OFFSET) / 10
