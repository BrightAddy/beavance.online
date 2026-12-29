"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ask, database, explain, type Payout } from "@/lib/seller/database";
import { readablePhone } from "@/lib/phone";
import { ErrorLine } from "./fields";

/** Times in Ghana, wherever the phone thinks it is. */
const readableTime = (time: string) =>
  new Date(time).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Accra" });

/** Warns that the payout number is about to change, with a way to stop it. */
export function ChangeWarning({ waiting, onStopped }: { waiting: NonNullable<Payout["waiting"]>; onStopped: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function stop() {
    setBusy(true);
    setError("");
    try {
      await ask(database.rpc("stop_payout_change"));
      await onStopped();
    } catch (problem) {
      setError(explain(problem));
      setBusy(false);
    }
  }

  return (
    <div role="alert" className="mt-3 rounded-lg border-2 border-alert p-4">
      <p className="font-semibold">Your payout number is changing</p>
      <p className="mt-1">
        From {readableTime(waiting.active_from)}, your money goes to {readablePhone(waiting.number)} ({waiting.network}, {waiting.holder}). If you
        did not ask for this, stop it now and change your PIN.
      </p>
      <ErrorLine>{error}</ErrorLine>
      <button type="button" disabled={busy} onClick={stop} className="button mt-3 bg-alert hover:bg-ink disabled:opacity-60">
        Stop this change
      </button>
    </div>
  );
}

/** What the seller still has to do before they can be paid. */
export function PayoutNotice() {
  const [payout, setPayout] = useState<Payout | null>(null);
  // The store still works without this, so a failure here stays quiet.
  const load = useCallback(() => ask(database.rpc("my_payout")).then(setPayout, () => {}), []);

  useEffect(() => {
    load();
  }, [load]);

  if (!payout) return null;
  if (payout.waiting) return <ChangeWarning waiting={payout.waiting} onStopped={load} />;
  const [title, text] = !payout.account
    ? ["Tell us where to send your money", "Add your mobile money number and your Ghana Card."]
    : !payout.card
      ? ["Send your Ghana Card", "We check it once, before your first payout."]
      : payout.card.status === "refused"
        ? ["Your Ghana Card was not accepted", payout.card.note ?? "Please send it again."]
        : [];
  if (!title) return null;
  return (
    <Link href="/sell/payout" className="mt-3 block rounded-lg border border-line p-4 hover:border-ink">
      <span className="block font-semibold">{title}</span>
      <span className="mt-1 block text-muted">{text}</span>
    </Link>
  );
}
