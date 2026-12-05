// WMM2025 (British Geological Survey) at 46.9524 N 6.8738 E on 1 January 2026, then its yearly drift.
const DECLINATION_2026_DEG = 3.146;
const DRIFT_DEG_PER_YEAR = 7.7 / 60;
const EPOCH_MS = Date.UTC(2026, 0, 1);
const YEAR_MS = 365.25 * 24 * 3600 * 1000;

/** Magnetic declination at Boudry, positive towards the east. */
export function declinationDeg(at: Date): number {
  return DECLINATION_2026_DEG + ((at.getTime() - EPOCH_MS) / YEAR_MS) * DRIFT_DEG_PER_YEAR;
}

export function magneticBearingDeg(trueDeg: number, at: Date): number {
  return (((trueDeg - declinationDeg(at)) % 360) + 360) % 360;
}
