import type { Failure, WriteFailure } from "../data/write-result";
import { fr } from "../i18n/fr";

/** Why a change to a site was not saved, as the diver reads it; « stranded » also says how many pins. */
export const SITE_FAILURES: Record<Exclude<WriteFailure, "stranded">, string> = {
  conflict: fr.sites.conflict,
  refused: fr.sites.refused,
  limited: fr.sites.limited,
  taken: fr.sites.taken,
  "in-use": fr.sites.inUse,
  "signed-out": fr.sites.signedOut,
  failed: fr.sites.failed,
};

export function siteFailureText(failure: Failure): string {
  return failure.status === "stranded"
    ? fr.sites.stranded(failure.pins)
    : SITE_FAILURES[failure.status];
}
