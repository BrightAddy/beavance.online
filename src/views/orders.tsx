"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AccountDoor } from "@/components/account-door";
import { SignIn } from "@/components/desk/sign-in";
import { Loading, LoadFailed } from "@/components/desk/states";
import { useAccount } from "@/components/desk/use-account";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/photo";
import { formatCedi } from "@/lib/catalogue";
import { savedOrders, type OrderSummary, type Stage } from "@/lib/order";
import { ask, database, explain } from "@/lib/seller/database";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Accra" });

const over = ({ status, shops }: OrderSummary) =>
  status === "expired" || status === "refunded" || (status === "paid" && shops.every(({ stage }) => stage === "delivered" || stage === "refused" || stage === "cancelled"));

/** Where a paid order is. With several stores, the one with the most left to do counts. */
function progress(shops: OrderSummary["shops"]) {
  const at = (...stages: Stage[]) => shops.some(({ stage }) => stages.includes(stage));
  if (at("packing")) return at("sent", "delivered") ? "Partly on its way" : "Paid, being packed";
  if (at("sent")) return "On its way";
  if (at("no_code")) return "Waiting for a delivery check";
  if (at("cancelled")) return "Cancelled, refunded";
  return at("refused") ? "Not handed over" : "Delivered";
}

const label = ({ status, cancelled, shops }: OrderSummary) =>
  ({
    held: "Not paid yet",
    paid: progress(shops),
    expired: cancelled ? "Cancelled" : "Not paid in time",
    refund_due: "Refund on its way",
    refunded: "Refunded",
  })[status];

export function OrdersView() {
  const account = useAccount();
  const [orders, setOrders] = useState<OrderSummary[]>();
  const [error, setError] = useState("");
  const person = account?.id;
  const known = account !== undefined;

  const load = useCallback(async () => {
    try {
      setOrders((await ask(database.rpc("my_orders", { tokens: savedOrders() }))) as OrderSummary[]);
      setError("");
    } catch (problem) {
      setError(explain(problem));
    }
  }, []);

  // Signing in or out changes which orders there are.
  useEffect(() => {
    if (known) load();
  }, [known, person, load]);

  if (!orders) return <main className="min-h-[70svh]">{error ? <LoadFailed message={error} onRetry={load} /> : <Loading />}</main>;

  return (
    <main className="mx-auto min-h-[70svh] max-w-2xl px-4 py-6 sm:px-6 md:py-10">
      <h1 className="heading">My orders</h1>
      {orders.length === 0 ? (
        <div className="mt-5 rounded-lg bg-mist px-6 py-12 text-center">
          <p className="font-display text-2xl font-semibold">No orders here yet</p>
          <Link href="/shop" className="button mt-6">
            Start shopping
          </Link>
        </div>
      ) : (
        <>
          <OrderList title="Ongoing" orders={orders.filter((order) => !over(order))} />
          <OrderList title="Past" orders={orders.filter(over)} />
          <Link href="/shop" className="button mt-8 h-13 px-8">
            Continue shopping
          </Link>
        </>
      )}

      <section className="mt-10 border-t border-line pt-6">
        {account ? (
          <AccountDoor key={account.id} phone={account.phone ?? ""} onChange={load} />
        ) : (
          <>
            <h2 className="text-xl font-semibold">Log in or sign up</h2>
            <p className="mb-5 mt-1 text-muted">Use the phone number you gave at checkout, and we will show every order made with it.</p>
            <SignIn help="We text you a code. Then you give your password, or choose one if you are new." />
          </>
        )}
      </section>
    </main>
  );
}

function OrderList({ title, orders }: { title: string; orders: OrderSummary[] }) {
  if (orders.length === 0) return null;
  return (
    <section className="mt-7">
      <h2 className="text-xl font-semibold">{title}</h2>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {orders.map((order) => {
          const [first, ...rest] = order.items;
          return (
            <li key={order.token}>
              <Link href={`/order/${order.token}`} className="flex items-center gap-3 py-4 hover:bg-mist">
                <span className="size-16 shrink-0 overflow-hidden rounded-md bg-mist">
                  <Photo name={first.photo} alt="" sizes="64px" />
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block font-semibold">{label(order)}</span>
                  <span className="mt-1 block truncate">
                    {first.name}
                    {rest.length > 0 && ` and ${rest.length} more`}
                  </span>
                  <span className="mt-1 block truncate text-sm text-muted">
                    {day.format(new Date(order.created_at))}, {order.shops.map(({ name }) => name).join(" and ")}
                  </span>
                </span>
                <span className="font-semibold">{formatCedi(order.total)}</span>
                <Icon name="right" className="size-5 shrink-0" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
