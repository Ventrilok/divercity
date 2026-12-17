import { useEffect } from "react";
import type { Account } from "../data/session";
import { setCoordinateFormat } from "../i18n/coordinate-format";

/** At each sign-in, shows positions in the format saved with the account; signed out, in WGS 84 decimal. */
export function useAccountCoordinateFormat(account: Account | null | undefined): void {
  const userId = account?.userId;
  const saved = account?.coordinateFormat ?? "wgs84";
  // Once per account: later changes come from the profile row, which shows them itself. Running again on every
  // session update could bring back a format older than the one just picked.
  useEffect(() => setCoordinateFormat(saved), [userId]);
}
