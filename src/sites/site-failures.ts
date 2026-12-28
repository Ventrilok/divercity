import type { Failure, WriteFailure } from "../data/write-result";
import { text } from "../i18n/text";

/** Why a change to a site was not saved, as the diver reads it; « stranded » also says how many pins. */
export const siteFailures = (): Record<Exclude<WriteFailure, "stranded">, string> => ({
  conflict: text.sites.conflict,
  refused: text.sites.refused,
  limited: text.sites.limited,
  taken: text.sites.taken,
  "in-use": text.sites.inUse,
  "unknown-lake": text.sites.unknownLake,
  "signed-out": text.sites.signedOut,
  failed: text.sites.failed,
});

export function siteFailureText(failure: Failure): string {
  return failure.status === "stranded"
    ? text.sites.stranded(failure.pins)
    : siteFailures()[failure.status];
}
