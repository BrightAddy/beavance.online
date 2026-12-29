"use client";

import { useState } from "react";
import { runPublic } from "@/lib/database";
import type { Order } from "@/lib/order";
import { ErrorLine } from "./desk/fields";
import { Icon } from "./icons";

const steps = ["Paid", "On its way", "Delivered"];

/** Where one store's package is, and the code to give at the door. */
export function StoreDelivery({ token, shop, onChanged }: { token: string; shop: Order["shops"][number]; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function renew() {
    setBusy(true);
    setError("");
    try {
      await runPublic("new_delivery_code", { order_token: token, target: shop.id });
      await onChanged();
    } catch {
      setError("That did not work. Check your connection and try again.");
    }
    setBusy(false);
  }

  if (shop.stage === "no_code" || shop.stage === "refused") {
    const [title, text] = {
      no_code: ["The seller says this was handed over without the code", "Beavance checks their photo before the sale is final."],
      refused: ["This package was not handed over", "The rider took it back because no code was given. You get the price of the items back, but not the delivery fee."],
    }[shop.stage];
    return (
      <div className="mt-3 rounded-lg bg-mist p-4">
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-muted">{text}</p>
      </div>
    );
  }

  const done = { packing: 1, sent: 2, delivered: 3 }[shop.stage];
  return (
    <div className="mt-3">
      <ol className="grid grid-cols-3 gap-2 text-sm font-medium">
        {steps.map((step, index) => (
          <li key={step} aria-current={index === done - 1 ? "step" : undefined} className={index < done ? "" : "text-muted"}>
            <span className={`mb-1.5 block h-1.5 rounded-full ${index < done ? "bg-palm" : "bg-line"}`} />
            {step}
          </li>
        ))}
      </ol>
      {shop.stage === "packing" && <p className="mt-3 text-muted">The seller is packing this. Your delivery code shows here when it leaves.</p>}
      {shop.code && (
        <div className="mt-4 rounded-lg border-2 border-palm p-4 text-center">
          <p className="font-semibold">Your delivery code</p>
          <p className="my-1 font-display text-5xl font-semibold tracking-[0.2em] [text-indent:0.2em]">{shop.code}</p>
          <p className="text-muted">Check the package first, then give the rider this code. Never give it by phone or before you have the package in front of you.</p>
        </div>
      )}
      {shop.locked && shop.stage === "sent" && (
        <div className="mt-4 rounded-lg border-2 border-alert p-4">
          <p className="font-semibold">Your code was typed wrong 5 times</p>
          <p className="mt-1 text-muted">It no longer works. If the rider is with you, make a new one.</p>
          <button type="button" disabled={busy} onClick={renew} className="button mt-3 disabled:opacity-60">
            Make a new code
          </button>
          <ErrorLine>{error}</ErrorLine>
        </div>
      )}
      {shop.stage === "delivered" && (
        <p className="mt-3 flex items-center gap-2 font-medium text-palm">
          <Icon name="check" className="size-5" />
          Handed over with your code
        </p>
      )}
    </div>
  );
}
