"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { rememberUnpaidOrder, unpaidOrder, type OrderAnswer } from "@/lib/order";

/** Reminds a shopper who left the payment page that their items are still set aside. */
export function UnpaidOrder() {
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const saved = unpaidOrder();
    if (!saved) return;
    let stopped = false;
    (async () => {
      const response = await fetch(`/api/order?token=${saved}`).catch(() => null);
      if (stopped || !response) return;
      const status = response.ok ? ((await response.json()) as OrderAnswer).order.status : null;
      // A paid order still has to be opened, which empties the cart.
      if (status === "held" || status === "paid") setToken(saved);
      else if (status || response.status === 404) rememberUnpaidOrder(null);
    })();
    return () => {
      stopped = true;
    };
  }, []);

  if (!token) return null;
  return (
    <p className="mt-4 rounded-lg bg-mist p-4">
      You have an order you started paying for.{" "}
      <Link href={`/order/${token}`} className="font-semibold underline underline-offset-4">
        See that order
      </Link>
    </p>
  );
}
