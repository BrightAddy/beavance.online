import type { User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { database } from "@/lib/seller/database";

/** Who is signed in: undefined until that is known, then the person or null. */
export function useAccount() {
  const [account, setAccount] = useState<User | null>();

  useEffect(() => {
    const { data } = database.auth.onAuthStateChange((_event, session) => {
      // Keeps the same object while the same person stays signed in, so nothing reloads when their session renews.
      setAccount((current) => (current && current.id === session?.user.id ? current : (session?.user ?? null)));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return account;
}
