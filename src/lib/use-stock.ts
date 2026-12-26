import { useEffect, useState } from "react";
import type { Product, Stock } from "./catalogue";
import { readRows } from "./database";

/** How often an open item checks what is left, in milliseconds. */
const interval = 10_000;

/** How many are left of an item, kept up to date while someone looks at it. */
export function useStock({ id, stock }: Product): Stock | undefined {
  const [fresh, setFresh] = useState(stock);

  useEffect(() => {
    if (!id) return;
    let stopped = false;
    async function check() {
      if (document.hidden) return;
      try {
        const rows = await readRows<{ option: string; quantity: number }>(`item_stock?item_id=eq.${id}&select=option,quantity`, {
          cache: "no-store",
        });
        // No rows means the seller took the item down.
        if (!stopped) setFresh(Object.fromEntries(rows.map((row) => [row.option, row.quantity])));
      } catch {
        // The connection dropped. The next check may get through.
      }
    }
    check();
    const timer = setInterval(check, interval);
    document.addEventListener("visibilitychange", check);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [id]);

  return fresh;
}
