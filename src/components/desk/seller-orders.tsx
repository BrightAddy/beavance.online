"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CodeForm } from "@/components/code-form";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/photo";
import { formatCedi } from "@/lib/catalogue";
import { nudgeRefunds, problems, type CodeAnswer, type Decision, type Stage } from "@/lib/order";
import { ghanaPhone, readablePhone } from "@/lib/phone";
import { ask, database, explain, Problem, readOrders, uploadProof, type SellerOrder } from "@/lib/seller/database";
import { useShare } from "./copy-link";
import { ErrorLine, Field, input } from "./fields";
import { useSeller } from "./seller-context";
import { Loading, LoadFailed } from "./states";

const time = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Accra" });

const outcomes: Record<Exclude<Stage, "packing" | "sent">, string> = {
  delivered: "Delivered with the code",
  no_code: "Delivered, no code. Beavance is checking",
  refused: "Code refused, package returned",
  cancelled: "Cancelled by Beavance",
};

const decisions: Record<Decision, string> = {
  refund_all: "Beavance refunded the shopper in full",
  refund_items: "Beavance refunded the items, not the delivery fee",
  no_refund: "Beavance decided there is no refund",
};

const quiet = "h-11 cursor-pointer font-medium underline underline-offset-4 disabled:opacity-60";

export function SellerOrders() {
  const [orders, setOrders] = useState<SellerOrder[]>();
  const [earnings, setEarnings] = useState<Earnings>();
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [found, money] = await Promise.all([readOrders(), ask(database.rpc("my_earnings"))]);
      setOrders(found);
      setEarnings(money as Earnings);
      setError("");
    } catch (problem) {
      setError(explain(problem));
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => !document.hidden && load(), 20_000);
    return () => clearInterval(timer);
  }, [load]);

  if (!orders) return error ? <LoadFailed message={error} onRetry={load} /> : <Loading />;

  const packing = orders.filter(({ stage }) => stage === "packing").reverse();
  const sent = orders.filter(({ stage }) => stage === "sent");
  const finished = orders.filter(({ stage }) => stage !== "packing" && stage !== "sent");

  return (
    <div className="mx-auto max-w-2xl py-6 md:py-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="heading">Orders</h1>
        <Link href="/sell" className="flex h-11 items-center font-medium underline underline-offset-4">
          Back to my store
        </Link>
      </div>
      <ErrorLine>{error}</ErrorLine>
      {orders.length === 0 && <p className="mt-5 rounded-lg bg-mist px-6 py-12 text-center text-lg">No orders yet. Paid orders show here.</p>}
      {earnings && orders.length > 0 && <Money earnings={earnings} />}
      <Group title="To pack" orders={packing} onChanged={load} />
      <Group title="On the way" orders={sent} onChanged={load} />
      <Group title="Finished" orders={finished} onChanged={load} />
    </div>
  );
}

type Earnings = { ready: number; coming: number; paid: { id: string; amount: number; number: string; paid_at: string }[] };

/** What the seller is owed. Orders move from coming to ready 24 hours after delivery. */
function Money({ earnings }: { earnings: Earnings }) {
  return (
    <section aria-label="Your money" className="mt-5 rounded-lg bg-mist p-4">
      <dl className="grid grid-cols-2 gap-4">
        <div>
          <dt className="text-muted">Ready to be paid</dt>
          <dd className="text-xl font-semibold">{formatCedi(earnings.ready)}</dd>
        </div>
        <div>
          <dt className="text-muted">Still coming</dt>
          <dd className="text-xl font-semibold">{formatCedi(earnings.coming)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-sm text-muted">Orders are ready 24 hours after delivery, if the shopper has not reported a problem.</p>
      {earnings.paid.length > 0 && (
        <details className="mt-2">
          <summary className="flex h-11 cursor-pointer items-center font-medium underline underline-offset-4">Payments to you ({earnings.paid.length})</summary>
          <ul className="space-y-1.5">
            {earnings.paid.map((payout) => (
              <li key={payout.id} className="flex justify-between gap-3">
                <span>
                  {time.format(new Date(payout.paid_at))}, to {readablePhone(payout.number)}
                </span>
                <span className="font-semibold">{formatCedi(payout.amount)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function Group({ title, orders, onChanged }: { title: string; orders: SellerOrder[]; onChanged: () => Promise<void> }) {
  if (orders.length === 0) return null;
  return (
    <section className="mt-7">
      <h2 className="text-xl font-semibold">
        {title} <span className="font-normal text-muted">({orders.length})</span>
      </h2>
      <ul className="mt-3 space-y-4">
        {orders.map((order) => (
          <OrderCard key={order.id} order={order} onChanged={onChanged} />
        ))}
      </ul>
    </section>
  );
}

function OrderCard({ order, onChanged }: { order: SellerOrder; onChanged: () => Promise<void> }) {
  const open = order.stage === "packing" || order.stage === "sent";
  return (
    <li className="rounded-lg border border-line p-4 md:p-5">
      <p className="flex justify-between gap-3 text-sm text-muted">
        <span>{order.reference}</span>
        <span>{time.format(new Date(order.paid_at))}</span>
      </p>
      {order.test && <p className="mt-2 rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-white">Test order. Do not send anything.</p>}
      {!open && <p className="mt-2 font-semibold">{outcomes[order.stage as keyof typeof outcomes]}</p>}
      {(order.problem || order.decision) && (
        <div className="mt-3 rounded-md bg-mist p-3">
          {order.problem && <p className="font-semibold">The shopper says: {problems[order.problem].toLowerCase()}</p>}
          {order.details && <p>“{order.details}”</p>}
          <p className="text-muted">{order.decision ? decisions[order.decision] : "Beavance is looking at it. Keep your messages with the shopper and rider."}</p>
          {order.note && <p>“{order.note}”</p>}
        </div>
      )}
      <ul className="mt-3 space-y-2">
        {order.items.map((item) => (
          <li key={`${item.name}${item.option}`} className="flex items-center gap-3">
            <span className="size-14 shrink-0 overflow-hidden rounded-md bg-mist">
              <Photo name={item.photo} alt="" sizes="56px" />
            </span>
            <span className="min-w-0 flex-1 truncate font-medium">
              {item.quantity} × {item.name}
              {item.option && `, ${item.option}`}
            </span>
            <span>{formatCedi(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>
      {open && (
        <p className="mt-3 border-t border-line pt-3">
          <span className="block font-medium">{order.buyer}</span>
          <a href={`tel:+${order.phone}`} className="font-medium underline underline-offset-4">
            {readablePhone(order.phone)}
          </a>
          <span className="block">
            {order.address}, {order.area}
          </span>
        </p>
      )}
      <p className="mt-3 flex justify-between border-t border-line pt-3">
        <span className="text-muted">
          Delivery {order.delivery_fee === 0 ? "is free" : formatCedi(order.delivery_fee)}, Beavance keeps {formatCedi(order.commission)}
        </span>
      </p>
      {order.stage === "packing" && <Pack order={order} onChanged={onChanged} />}
      {order.stage === "sent" && <OnTheWay order={order} onChanged={onChanged} />}
    </li>
  );
}

/** Runs one action at a time and says what went wrong. */
function useWork(onChanged: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
  return { busy, error, run };
}

function Pack({ order, onChanged }: { order: SellerOrder; onChanged: () => Promise<void> }) {
  const { store } = useSeller();
  const { busy, error, run } = useWork(onChanged);
  return (
    <div className="mt-4">
      <p className="mb-3 text-muted">Pack it, then take a photo of the items in the package. It is your proof if there is a problem.</p>
      <PhotoButton
        busy={busy}
        label="Take photo and mark as sent"
        onChoose={(file) => run(async () => ask(database.rpc("send_order", { target: order.id, photo: await uploadProof(store.owner, file) })))}
      />
      <ErrorLine>{error}</ErrorLine>
    </div>
  );
}

function OnTheWay({ order, onChanged }: { order: SellerOrder; onChanged: () => Promise<void> }) {
  const { copied, share } = useShare();
  const { busy, error, run } = useWork(onChanged);
  const [panel, setPanel] = useState<"code" | "no_code" | "refused" | null>(null);

  return (
    <div className="mt-4 space-y-3">
      <button type="button" onClick={() => share(`rider/${order.rider_token}`)} className="button h-14 w-full text-lg">
        <span aria-live="polite">{copied ? "Link copied" : "Send link to rider"}</span>
      </button>
      <p className="text-sm text-muted">The rider sees the address and types the shopper’s code there. The link stops working after delivery.</p>
      {panel === null && (
        <div className="flex flex-wrap gap-x-5">
          <button type="button" onClick={() => setPanel("code")} className={quiet}>
            Type the code myself
          </button>
          <button type="button" onClick={() => setPanel("no_code")} className={quiet}>
            Delivered, no code
          </button>
          <button type="button" onClick={() => setPanel("refused")} className={quiet}>
            Code refused
          </button>
          <button type="button" disabled={busy} onClick={() => run(() => ask(database.rpc("replace_rider_link", { target: order.id })))} className={quiet}>
            Replace rider link
          </button>
        </div>
      )}
      {panel === "code" && (
        <CodeForm
          locked={order.locked}
          onTry={async (typed) => (await ask(database.rpc("seller_deliver", { target: order.id, typed }))) as CodeAnswer}
          onDone={onChanged}
        />
      )}
      {panel === "no_code" && <NoCode order={order} onChanged={onChanged} />}
      {panel === "refused" && (
        <div className="rounded-lg bg-mist p-4">
          <p className="font-semibold">Is the package coming back to you?</p>
          <p className="mt-1 text-muted">
            Use this only if the shopper would not give the code. They get the price of the items back, but not the delivery fee. You cannot undo this. Add the items
            to your stock again when you have them.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await ask(database.rpc("report_refused", { target: order.id }));
                await nudgeRefunds();
              })
            }
            className="button mt-3 bg-alert hover:bg-ink disabled:opacity-60"
          >
            Yes, it is coming back
          </button>
        </div>
      )}
      {panel && (
        <button type="button" onClick={() => setPanel(null)} className={quiet}>
          Back
        </button>
      )}
      <ErrorLine>{error}</ErrorLine>
    </div>
  );
}

function NoCode({ order, onChanged }: { order: SellerOrder; onChanged: () => Promise<void> }) {
  const { store } = useSeller();
  const { busy, error, run } = useWork(onChanged);
  const [rider, setRider] = useState("");
  const [phone, setPhone] = useState("");

  return (
    <div className="space-y-4 rounded-lg bg-mist p-4">
      <p>
        <span className="block font-semibold">Handed over without a code</span>
        <span className="text-muted">Beavance checks your proof before you are paid, and a photo may not be enough. You cannot undo this.</span>
      </p>
      <Field label="Rider’s name">
        {(props) => <input {...props} maxLength={60} value={rider} onChange={(event) => setRider(event.target.value)} className={input} />}
      </Field>
      <Field label="Rider’s phone number">
        {(props) => <input {...props} type="tel" placeholder="024 123 4567" value={phone} onChange={(event) => setPhone(event.target.value)} className={input} />}
      </Field>
      <PhotoButton
        busy={busy}
        label="Add photo and report"
        onChoose={(file) =>
          run(async () => {
            const number = ghanaPhone(phone);
            if (rider.trim().length < 2) throw new Problem("Type the rider’s name first.");
            if (!number) throw new Problem("Check the rider’s phone number. It must be a Ghana number.");
            await ask(database.rpc("report_no_code", { target: order.id, photo: await uploadProof(store.owner, file), rider: rider.trim(), phone: number }));
          })
        }
      />
      <ErrorLine>{error}</ErrorLine>
    </div>
  );
}

function PhotoButton({ label, busy, onChoose }: { label: string; busy: boolean; onChoose: (file: File) => void }) {
  return (
    <label className={`button h-14 w-full text-center text-lg has-focus-visible:outline-3 has-focus-visible:outline-palm ${busy ? "pointer-events-none opacity-60" : ""}`}>
      <Icon name="sell" className="mr-1.5 size-5" />
      {busy ? "Saving" : label}
      <input
        type="file"
        accept="image/*"
        disabled={busy}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onChoose(file);
          // Lets the same photo be chosen again after a failure.
          event.target.value = "";
        }}
      />
    </label>
  );
}
