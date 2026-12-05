import { useEffect, useState } from "react";
import { watchAccount } from "../data/session";

/** The signed-in diver's id; `null` for a visitor, `undefined` until the stored session has been read. */
export function useSessionUser(): string | null | undefined {
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  useEffect(() => watchAccount((account) => setUserId(account ? account.userId : null)), []);
  return userId;
}
