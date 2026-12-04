// Terrain-RGB tiles store a height in each pixel: the three colour channels form one
// 24-bit number, counted in tenths of a metre above a −10 000 m floor.

const TERRAIN_FLOOR_M = -10_000;
const TERRAIN_STEP_M = 0.1;

export function heightFromTerrainRgb(red: number, green: number, blue: number): number {
  const rawValue = red * 65_536 + green * 256 + blue;
  const heightM = TERRAIN_FLOOR_M + rawValue * TERRAIN_STEP_M;
  // Rounding to the decimetre removes the floating-point noise of the multiplication.
  return Math.round(heightM * 10) / 10;
}

// Only ground under the lake level is water; a height of 0 m or more means no depth
// to show, so it is null rather than 0 (a 0 would read as a dive at the surface).
export function depthFromHeight(heightM: number): number | null {
  return heightM < 0 ? -heightM : null;
}
