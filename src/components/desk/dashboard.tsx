"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/photo";
import { formatCedi } from "@/lib/catalogue";
import { ask, database, explain, readOrders, type SellerItem, type SellerStore } from "@/lib/seller/database";
import { CopyLink } from "./copy-link";
import { ErrorLine } from "./fields";
import { PayoutNotice } from "./payout-notice";
import { useSeller } from "./seller-context";

export const left = (item: SellerItem) => item.item_stock.reduce((sum, { quantity }) => sum + quantity, 0);

export function Dashboard() {
  const { store, items, setItems } = useSeller();
  const [error, setError] = useState("");
  /** Paid orders the seller still has to pack. */
  const [waiting, setWaiting] = useState(0);

  useEffect(() => {
    const count = () => readOrders().then((orders) => setWaiting(orders.filter(({ stage }) => stage === "packing").length), () => {});
    count();
    const timer = setInterval(() => !document.hidden && count(), 30_000);
    return () => clearInterval(timer);
  }, []);

  async function toggle(item: SellerItem) {
    const hidden = !item.hidden;
    const show = (value: boolean) => setItems((current) => current.map((other) => (other.id === item.id ? { ...other, hidden: value } : other)));
    show(hidden);
    setError("");
    try {
      await ask(database.rpc("set_item_hidden", { target: item.id, hide: hidden }));
    } catch (problem) {
      show(!hidden);
      setError(explain(problem));
    }
  }

  return (
    <div className="py-6 md:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="heading">{store.name}</h1>
        <div className="flex flex-wrap gap-x-5">
          <Link href="/sell/delivery" className="flex h-11 items-center font-medium underline underline-offset-4">
            Delivery fees
          </Link>
          <Link href="/sell/payout" className="flex h-11 items-center font-medium underline underline-offset-4">
            Getting paid
          </Link>
          <Link href="/sell/store" className="flex h-11 items-center font-medium underline underline-offset-4">
            Store details
          </Link>
        </div>
      </div>
      <Status store={store} empty={items.length === 0} />
      <PayoutNotice />
      {!store.place && (
        <Link href="/sell/store" className="mt-3 block rounded-lg border border-line p-4 hover:border-ink">
          <span className="block font-semibold">Say where you send from</span>
          <span className="mt-1 block text-muted">Pick your area once and we work out every delivery fee. Shoppers cannot buy from you before that.</span>
        </Link>
      )}

      <Link href="/sell/orders" className="mt-3 flex items-center gap-3 rounded-lg border border-line p-4 hover:border-ink">
        <Icon name="orders" />
        <span className="flex-1 text-lg font-semibold">Orders</span>
        {waiting > 0 && <span className="rounded-full bg-live px-3 py-1 text-sm font-bold text-white">{waiting} to pack</span>}
        <Icon name="right" className="size-5" />
      </Link>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <Link href="/sell/item" className="button h-14 px-4 text-lg">
          <Icon name="sell" className="mr-1.5 size-5" />
          Add item
        </Link>
        <Link href="/sell/live" className="button h-14 bg-live px-4 text-lg hover:bg-alert">
          <Icon name="live" className="mr-2 size-6" />
          Live screen
        </Link>
      </div>

      <h2 className="mt-9 text-xl font-semibold">
        Your items {items.length > 0 && <span className="font-normal text-muted">({items.length})</span>}
      </h2>
      <ErrorLine>{error}</ErrorLine>
      {items.length === 0 ? (
        <p className="mt-3 rounded-lg bg-mist px-6 py-12 text-center text-lg">
          Nothing here yet. Add the first thing you want to sell.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-3">
              <Link href={`/sell/item?id=${item.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
                <span className={`size-18 shrink-0 overflow-hidden rounded-md bg-mist ${item.hidden || item.blocked ? "opacity-45" : ""}`}>
                  <Photo name={item.photos[0]} alt="" sizes="72px" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-medium group-hover:underline">{item.name}</span>
                  <span className="block font-semibold text-palm">{formatCedi(item.price)}</span>
                  <span className={`block text-sm ${left(item) === 0 || item.blocked ? "font-medium text-alert" : "text-muted"}`}>
                    {item.blocked ? "Taken down by Beavance" : left(item) === 0 ? "Sold out" : `${left(item)} left`}
                  </span>
                </span>
              </Link>
              {!item.blocked && (
                <button
                  type="button"
                  onClick={() => toggle(item)}
                  aria-label={`${item.hidden ? "Show" : "Hide"} ${item.name}`}
                  className="h-11 shrink-0 cursor-pointer rounded-full border border-line px-4 text-sm font-semibold hover:border-ink"
                >
                  {item.hidden ? "Show" : "Hide"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={() => database.auth.signOut({ scope: "local" })}
        className="mt-10 h-11 cursor-pointer font-medium text-muted underline underline-offset-4"
      >
        Sign out
      </button>
    </div>
  );
}

function Status({ store, empty }: { store: SellerStore; empty: boolean }) {
  if (store.status === "approved") {
    return (
      <div className="mt-3">
        <CopyLink path={store.slug} />
        {empty && <p className="mt-2 text-muted">Your link opens once you add your first item.</p>}
      </div>
    );
  }
  const [title, text] = {
    pending: ["We are checking your store", "Add your items while you wait. They go on sale here as soon as your store is approved."],
    refused: ["Your store was not approved", "Fix this in Store details and save. We will look at it again."],
    paused: ["Your store is paused", "Shoppers cannot see it or your items."],
  }[store.status];
  return (
    <div className="mt-3 rounded-lg bg-mist p-4">
      <p className="font-semibold">{title}</p>
      {store.note && <p className="mt-1 font-medium">“{store.note}”</p>}
      <p className="mt-1 text-muted">{text}</p>
    </div>
  );
}
