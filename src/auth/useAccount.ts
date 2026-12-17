import { useEffect, useState } from "react";
import { getDisplayName } from "../data/profiles";
import { watchAccount, type Account } from "../data/session";
import { useAccountLanguage } from "./useAccountLanguage";

type LoadedName = { userId: string; displayName: string | null };

// `undefined` until the stored session has been read.
export function useAccount(): {
  account: Account | null | undefined;
  displayName: string | null;
  setDisplayName: (displayName: string) => void;
} {
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [loaded, setLoaded] = useState<LoadedName | null>(null);

  useEffect(() => watchAccount(setAccount), []);
  useAccountLanguage(account);

  const userId = account?.userId;
  useEffect(() => {
    if (!userId) return;
    let current = true;
    void getDisplayName(userId).then((displayName) => {
      if (current) setLoaded({ userId, displayName });
    });
    return () => {
      current = false;
    };
  }, [userId]);

  // A name loaded for a previous account is never shown for the current one.
  const displayName = loaded && loaded.userId === userId ? loaded.displayName : null;
  function setDisplayName(name: string) {
    if (userId) setLoaded({ userId, displayName: name });
  }
  return { account, displayName, setDisplayName };
}
