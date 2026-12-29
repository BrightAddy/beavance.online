"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatCedi } from "@/lib/catalogue";
import { nudgeRefunds, problems, type Decision, type ProblemKind, type Stage } from "@/lib/order";
import { readablePhone } from "@/lib/phone";
import { ask, database, explain } from "@/lib/seller/database";
import { ErrorLine, Field, input } from "./fields";
import { Loading, LoadFailed } from "./states";
import { useAccount } from "./use-account";

type Problem = {
  id: string;
  reference: string;
  test: boolean;
  paid_at: string;
  stage: Stage;
  sent_at: string | null;
  finished_at: string | null;
  area: string;
  address: string;
  items_total: number;
  delivery_fee: number;
  items: { name: string; option: string; price: number; quantity: number }[];
  problem: ProblemKind | null;
  details: string | null;
  problem_at: string | null;
  photos: number;
  packing_photo: string | null;
  handover_photo: string | null;
  rider_name: string | null;
  rider_phone: string | null;
  decision: Decision | null;
  note: string | null;
  decided_at: string | null;
  open: boolean;
  waiting: boolean;
  shop: string;
  seller: string | null;
  seller_phone: string | null;
  buyer: string;
  buyer_phone: string;
  reports: number;
  refusals: number;
  blocked: boolean;
  refunds: { id: string; amount: number; status: "due" | "sending" | "sent" | "failed"; problem: string | null }[];
};

const time = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Accra" });
const when = (value: string | null) => (value ? time.format(new Date(value)) : "Not yet");

const stages: Record<Stage, string> = {
  packing: "Never sent",
  sent: "Sent, no code entered",
  delivered: "Delivered",
  no_code: "Handed over without a code",
  refused: "Code refused, package went back",
  cancelled: "Cancelled",
};
const decisions: Record<Decision, string> = { refund_all: "Refunded in full", refund_items: "Items refunded", no_refund: "No refund" };
const quiet = "h-11 cursor-pointer font-medium underline underline-offset-4 disabled:opacity-60";

/** Where the admin settles reports, unproven deliveries and refunds that did not go through. */
export function ProblemDesk() {
  const account = useAccount();
  const [list, setList] = useState<Problem[]>();
  const [error, setError] = useState("");
  const id = account?.id;

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setList((await ask(database.rpc("problem_list"))) as Problem[]);
      setError("");
    } catch (problem) {
      setError(problem && typeof problem === "object" && "message" in problem && problem.message === "not_admin" ? "This page is only for Beavance." : explain(problem));
    }
  }, [id]);

  useEffect(() => {
    // Sends any refund that was decided but never left.
    nudgeRefunds().then(load);
  }, [load]);

  if (account === null) {
    return (
      <div className="py-24 text-center">
        <Link href="/admin" className="button">
          Sign in first
        </Link>
      </div>
    );
  }
  if (!list) return error ? <LoadFailed message={error} onRetry={load} /> : <Loading />;

  const open = list.filter((row) => row.open);
  const settled = list.filter((row) => !row.open);
  return (
    <div className="mx-auto max-w-2xl py-6 md:py-10">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h1 className="heading">Problems to settle ({open.length})</h1>
        <Link href="/admin" className="flex h-11 items-center font-medium underline underline-offset-4">
          Back to stores
        </Link>
      </div>
      <ErrorLine>{error}</ErrorLine>
      {open.length === 0 && <p className="mt-4 rounded-lg bg-mist px-6 py-10 text-center text-lg">Nothing to settle.</p>}
      <ul className="mt-4 space-y-4">
        {open.map((row) => (
          <Row key={row.id} row={row} onChanged={load} />
        ))}
      </ul>
      {settled.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-semibold">Settled</h2>
          <ul className="mt-3 space-y-4">
            {settled.map((row) => (
              <Row key={row.id} row={row} onChanged={load} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Row({ row, onChanged }: { row: Problem; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  /** The decision being confirmed. */
  const [chosen, setChosen] = useState<Decision | null>(null);

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await work();
      await onChanged();
    } catch (problem) {
      setError(explain(problem));
    }
    setBusy(false);
  }

  const undecided = !row.decision && (row.problem || row.stage === "no_code");
  const total = row.items_total + row.delivery_fee;
  const choices: [Decision, string][] = [
    ["refund_all", `Refund ${formatCedi(total)}`],
    ...(row.delivery_fee > 0 ? ([["refund_items", `Refund the items only, ${formatCedi(row.items_total)}`]] as [Decision, string][]) : []),
    ["no_refund", row.stage === "no_code" ? "No refund, it was delivered" : "No refund"],
  ];

  return (
    <li className="rounded-lg border border-line p-4 md:p-5">
      <p className="flex justify-between gap-3 text-sm text-muted">
        <span>{row.reference}</span>
        <span>{when(row.problem_at ?? row.finished_at)}</span>
      </p>
      {row.test && <p className="mt-2 rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-white">Test order. No real money.</p>}
      <h3 className="mt-2 text-lg font-semibold">{row.problem ? problems[row.problem] : stages[row.stage]}</h3>
      {row.details && <p className="mt-1">“{row.details}”</p>}
      {row.waiting && <p className="mt-1 font-medium">The shopper has until 24 hours after the handover to answer. Wait for that unless you are sure.</p>}

      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5">
        <dt className="text-muted">Items</dt>
        <dd>{row.items.map((item) => `${item.quantity} × ${item.name}${item.option && `, ${item.option}`}`).join("; ")}</dd>
        <dt className="text-muted">Paid</dt>
        <dd>
          {formatCedi(total)}, {when(row.paid_at)}
        </dd>
        <dt className="text-muted">Sent</dt>
        <dd>{when(row.sent_at)}</dd>
        <dt className="text-muted">Delivery</dt>
        <dd>
          {stages[row.stage]}
          {row.finished_at && `, ${when(row.finished_at)}`}
        </dd>
        <dt className="text-muted">Address</dt>
        <dd>
          {row.address}, {row.area}
        </dd>
        <Person label="Shopper" name={row.buyer} phone={row.buyer_phone} />
        <Person label="Seller" name={`${row.seller ?? "Closed"}, ${row.shop}`} phone={row.seller_phone} />
        {row.rider_name && <Person label="Rider" name={row.rider_name} phone={row.rider_phone} />}
        <dt className="text-muted">This shopper</dt>
        <dd className={row.reports + row.refusals > 2 ? "font-semibold text-alert" : ""}>
          {row.reports} {row.reports === 1 ? "report" : "reports"}, {row.refusals} refused {row.refusals === 1 ? "code" : "codes"} so far
        </dd>
      </dl>

      <Evidence row={row} />

      {row.refunds.map((refund) => (
        <div key={refund.id} className="mt-3 rounded-md bg-mist p-3">
          <p className="font-medium">
            Refund of {formatCedi(refund.amount)}: {{ due: "about to be sent", sending: "no answer from Paystack", sent: "sent", failed: "refused by Paystack" }[refund.status]}
          </p>
          {refund.problem && <p>“{refund.problem}”</p>}
          {(refund.status === "failed" || refund.status === "sending") && (
            <>
              <p className="mt-1 text-muted">Look for this order number under Refunds in Paystack first, so the shopper is not paid twice.</p>
              <div className="flex flex-wrap gap-x-5">
                <button type="button" disabled={busy} className={quiet} onClick={() => run(() => ask(database.rpc("fix_refund", { target: refund.id, was_sent: true })))}>
                  It was sent
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className={quiet}
                  onClick={() =>
                    run(async () => {
                      await ask(database.rpc("fix_refund", { target: refund.id, was_sent: false }));
                      await nudgeRefunds();
                    })
                  }
                >
                  It was not sent, try again
                </button>
              </div>
            </>
          )}
        </div>
      ))}

      {row.decision && (
        <p className="mt-3">
          <span className="font-semibold">{decisions[row.decision]}</span>, {when(row.decided_at)}
          {row.note && <span className="block">“{row.note}”</span>}
        </p>
      )}
      {undecided && (
        <div className="mt-5 space-y-3 border-t border-line pt-4">
          {chosen ? (
            <>
              <Field label="Your reason" help="The shopper and the seller both see this.">
                {(props) => <textarea {...props} rows={2} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} className={`${input} h-auto py-3`} />}
              </Field>
              {chosen !== "no_refund" && row.stage === "delivered" && row.problem !== "not_arrived" && (
                <p className="font-medium">Has the seller got the item back? Refund only after that.</p>
              )}
              <p className="text-muted">You cannot undo this.</p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await ask(database.rpc("decide_problem", { target: row.id, new_decision: chosen, note }));
                      if (chosen !== "no_refund") await nudgeRefunds();
                    })
                  }
                  className="button disabled:opacity-60"
                >
                  {choices.find(([decision]) => decision === chosen)?.[1]}
                </button>
                <button type="button" onClick={() => setChosen(null)} className={quiet}>
                  Back
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap gap-2">
              {choices.map(([decision, label]) => (
                <button
                  key={decision}
                  type="button"
                  onClick={() => setChosen(decision)}
                  className="min-h-12 cursor-pointer rounded-full border border-line px-5 font-semibold hover:border-ink"
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <ErrorLine>{error}</ErrorLine>
      <button type="button" disabled={busy} className={`${quiet} mt-2`} onClick={() => run(() => ask(database.rpc("block_shopper", { shopper: row.buyer_phone, block: !row.blocked })))}>
        {row.blocked ? "Let this shopper order again" : "Block this shopper’s number"}
      </button>
    </li>
  );
}

function Person({ label, name, phone }: { label: string; name: string; phone: string | null }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd>
        {name}
        {phone && (
          <>
            ,{" "}
            <a href={`tel:+${phone}`} className="font-medium underline underline-offset-4">
              {readablePhone(phone)}
            </a>
          </>
        )}
      </dd>
    </>
  );
}

/** The seller's photos next to the shopper's. Loaded only when asked for, because they are large. */
function Evidence({ row }: { row: Problem }) {
  const [photos, setPhotos] = useState<{ label: string; src: string }[]>();
  const [error, setError] = useState("");
  if (!row.packing_photo && !row.handover_photo && row.photos === 0) return <p className="mt-3 text-muted">No photos.</p>;

  async function show() {
    try {
      const stored = async (label: string, name: string | null) => {
        if (!name) return [];
        const data = await ask(database.storage.from("proof").createSignedUrl(name, 3600));
        return data ? [{ label, src: data.signedUrl }] : [];
      };
      const sent = row.photos > 0 ? ((await ask(database.rpc("problem_photos", { target: row.id }))) as string[]) : [];
      setPhotos([
        ...(await stored("Seller, packing", row.packing_photo)),
        ...(await stored("Seller, handover", row.handover_photo)),
        ...sent.map((photo) => ({ label: "Shopper", src: `data:image/jpeg;base64,${photo}` })),
      ]);
    } catch (problem) {
      setError(explain(problem));
    }
  }

  if (!photos) {
    return (
      <>
        <button type="button" onClick={show} className={`${quiet} mt-2`}>
          Show the photos
        </button>
        <ErrorLine>{error}</ErrorLine>
      </>
    );
  }
  return (
    <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {photos.map(({ label, src }) => (
        <li key={src}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={`Photo from: ${label}`} className="w-full rounded-md bg-mist" />
          <p className="mt-1 text-sm font-medium">{label}</p>
        </li>
      ))}
    </ul>
  );
}
