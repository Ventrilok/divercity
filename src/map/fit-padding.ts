// The filters and the view choices at the top of the map, the depth and the scale at its foot.
const CONTROLS_ABOVE_PX = 120;
const CONTROLS_BELOW_PX = 100;

/** The room left around an extent the map fits: clear of the controls, but never over half the height of the map. */
export function fitPaddingPx(mapHeightPx: number) {
  const share = Math.min(1, mapHeightPx / 2 / (CONTROLS_ABOVE_PX + CONTROLS_BELOW_PX));
  return {
    top: CONTROLS_ABOVE_PX * share,
    // The tools column.
    right: 76,
    bottom: CONTROLS_BELOW_PX * share,
    left: 16,
  };
}
