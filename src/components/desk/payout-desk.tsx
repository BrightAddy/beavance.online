"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatCedi } from "@/lib/catalogue";
import { readablePhone } from "@/lib/phone";
import { ask, database, explain } from "@/lib/seller/database";
import { ErrorLine } from "./fields";
import { Loading, LoadFailed } from "./states";

type Account = { network: string; number: string; holder: string };
type Due = {
  shop: string;
  name: string;
  seller: string;
  phone: string;
  test: boolean;
  amount: number;
  orders: { id: string; reference: string; amount: number }[];
  /** null until the admin has approved the seller's Ghana Card and number. */
  account: Account | null;
};
type Paid = Account & { id: string; shop_name: string; amount: number; test: boolean; paid_at: string };

const time = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Accra" });

/** Who to pay, how much and where. The admin sends the money themselves, then records it here. */
export function PayoutDesk() {
  const [list, setList] = useState<{ due: Due[]; paid: Paid[] }>();
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setList((await ask(database.rpc("payouts_due"))) as { due: Due[]; paid: Paid[] });
      setError("");
    } catch (problem) {
      setError(explain(problem));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!list) return error ? <LoadFailed message={error} onRetry={load} /> : <Loading />;

  return (
    <div className="mx-auto max-w-2xl py-6 md:py-10">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h1 className="heading">Pay sellers ({list.due.length})</h1>
        <Link href="/admin" className="flex h-11 items-center font-medium underline underline-offset-4">
          Back to stores
        </Link>
      </div>
      <p className="mt-2 text-muted">Orders show here 24 hours after delivery, if no problem is open. This page never sends money by itself.</p>
      <ErrorLine>{error}</ErrorLine>
      {list.due.length === 0 && <p className="mt-4 rounded-lg bg-mist px-6 py-10 text-center text-lg">Nobody to pay now.</p>}
      <ul className="mt-4 space-y-4">
        {list.due.map((due) => (
          <DueRow key={`${due.shop}${due.test}`} due={due} onPaid={load} />
        ))}
      </ul>
      {list.paid.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-semibold">Paid</h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {list.paid.map((payout) => (
              <li key={payout.id} className="flex justify-between gap-3 py-3">
                <span>
                  <span className="block font-medium">
                    {payout.shop_name}
                    {payout.test && " (test)"}
                  </span>
                  <span className="block text-sm text-muted">
                    {time.format(new Date(payout.paid_at))}, {payout.network} {readablePhone(payout.number)}
                  </span>
                </span>
                <span className="font-semibold">{formatCedi(payout.amount)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function DueRow({ due, onPaid }: { due: Due; onPaid: () => Promise<void> }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function record(account: Account) {
    setBusy(true);
    setError("");
    try {
      await ask(database.rpc("record_payout", { parts: due.orders.map(({ id }) => id), expected: due.amount, sent_to: account.number }));
      await onPaid();
    } catch (problem) {
      setError(explain(problem));
    }
    setBusy(false);
  }

  return (
    <li className="rounded-lg border border-line p-4 md:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold leading-tight">{due.name}</h2>
          <p className="mt-0.5 text-muted">
            {due.seller}, {readablePhone(due.phone)}
          </p>
        </div>
        <p className="text-xl font-semibold text-palm">{formatCedi(due.amount)}</p>
      </div>
      {due.test && <p className="mt-3 rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-white">Test orders. Do not send any money.</p>}
      <ul className="mt-3 space-y-1 text-sm text-muted">
        {due.orders.map((order) => (
          <li key={order.id} className="flex justify-between gap-3">
            <span>{order.reference}</span>
            <span>{formatCedi(order.amount)}</span>
          </li>
        ))}
      </ul>
      {due.account ? (
        <div className="mt-4 border-t border-line pt-4">
          <p>
            Send to <strong>{readablePhone(due.account.number)}</strong> on {due.account.network}, in the name <strong>{due.account.holder}</strong>.
          </p>
          {sure ? (
            <div className="mt-3">
              <p className="font-medium">Have you sent {formatCedi(due.amount)}? You cannot undo this.</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <button type="button" disabled={busy} onClick={() => due.account && record(due.account)} className="button disabled:opacity-60">
                  Yes, I sent it
                </button>
                <button type="button" onClick={() => setSure(false)} className="h-11 cursor-pointer font-medium underline underline-offset-4">
                  Back
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setSure(true)} className="button mt-3">
              Mark as paid
            </button>
          )}
        </div>
      ) : (
        <p className="mt-4 rounded-md bg-mist p-3 font-medium">Do not pay yet. Their Ghana Card or payout number is not approved.</p>
      )}
      <ErrorLine>{error}</ErrorLine>
    </li>
  );
}
