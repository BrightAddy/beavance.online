"use client";

import { useState } from "react";
import { runPublic } from "@/lib/database";
import { formatCedi } from "@/lib/catalogue";
import type { Order } from "@/lib/order";
import { ErrorLine } from "./desk/fields";
import { Icon } from "./icons";
import { ProblemForm } from "./problem-form";

const steps = ["Paid", "On its way", "Delivered"];

/** Where one store's package is, and the code to give at the door. */
export function StoreDelivery({ token, shop, onChanged }: { token: string; shop: Order["shops"][number]; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reporting, setReporting] = useState(false);

  /** Changes something about this package, using the order's private link. */
  async function change(name: "new_delivery_code" | "confirm_received") {
    setBusy(true);
    setError("");
    try {
      await runPublic(name, { order_token: token, target: shop.id });
      await onChanged();
    } catch {
      setError("That did not work. Check your connection and try again.");
    }
    setBusy(false);
  }

  const report = shop.can_report && !reporting && (
    <button type="button" onClick={() => setReporting(true)} className="h-11 cursor-pointer font-medium underline underline-offset-4">
      {shop.stage === "no_code" ? "No, it never came" : "Report a problem"}
    </button>
  );
  return (
    <div className="mt-3">
      <Progress shop={shop} />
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
          <button type="button" disabled={busy} onClick={() => change("new_delivery_code")} className="button mt-3 disabled:opacity-60">
            Make a new code
          </button>
        </div>
      )}
      {shop.stage === "delivered" && !shop.reported && (
        <p className="mt-3 flex items-center gap-2 font-medium text-palm">
          <Icon name="check" className="size-5" />
          Delivered
        </p>
      )}
      {shop.stage === "refused" && (
        <Note title="This package was not handed over">
          The rider took it back because no code was given. You get the price of the items back, but not the delivery fee.
        </Note>
      )}
      {shop.stage === "no_code" && !shop.reported && !shop.decision && (
        <Note title="Did this arrive?">
          The seller says it was handed over without your code. If you do not answer within 24 hours, Beavance checks the seller’s photo and decides.
          {!reporting && (
            <button type="button" disabled={busy} onClick={() => change("confirm_received")} className="button mt-3 flex disabled:opacity-60">
              Yes, I have it
            </button>
          )}
        </Note>
      )}
      {shop.reported && !shop.decision && <Note title="We have your report">Beavance is looking at it. The answer shows here.</Note>}
      {shop.decision && (
        <Note title={shop.decision === "no_refund" ? "Beavance checked this and there is no refund" : "Beavance decided to refund you"}>{shop.note && `“${shop.note}”`}</Note>
      )}
      {shop.refunded > 0 && <p className="mt-3 font-medium">Refund: {formatCedi(shop.refunded)}. It can take 3 to 10 working days to reach you.</p>}
      <ErrorLine>{error}</ErrorLine>
      {report}
      {reporting && shop.can_report && <ProblemForm token={token} shop={shop} onSent={onChanged} onCancel={() => setReporting(false)} />}
    </div>
  );
}

function Note({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-3 rounded-lg bg-mist p-4">
      <p className="font-semibold">{title}</p>
      <div className="mt-1 text-muted">{children}</div>
    </div>
  );
}

/** Three steps for a delivery that goes as it should. Anything else has its own words. */
function Progress({ shop }: { shop: Order["shops"][number] }) {
  const done = { packing: 1, sent: 2, delivered: 3, no_code: 0, refused: 0, cancelled: 0 }[shop.stage];
  if (done === 0) return null;
  return (
    <ol className="grid grid-cols-3 gap-2 text-sm font-medium">
      {steps.map((step, index) => (
        <li key={step} aria-current={index === done - 1 ? "step" : undefined} className={index < done ? "" : "text-muted"}>
          <span className={`mb-1.5 block h-1.5 rounded-full ${index < done ? "bg-palm" : "bg-line"}`} />
          {step}
        </li>
      ))}
    </ol>
  );
}
