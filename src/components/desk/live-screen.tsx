"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/photo";
import { formatCedi } from "@/lib/catalogue";
import { ask, database, explain, type SellerItem } from "@/lib/seller/database";
import { left } from "./dashboard";
import { useSeller } from "./seller-context";

type Sale = { item: SellerItem; option: string };

const describe = ({ item, option }: Sale) => (option ? `${item.name}, ${option}` : item.name);

/** Big tiles to tap while talking on a live. Each tap takes one off the stock that shoppers see. */
export function LiveScreen() {
  const { items, setItems, reload } = useSeller();
  const [last, setLast] = useState<Sale | null>(null);
  const [error, setError] = useState("");

  // Someone may be helping from a second phone.
  useEffect(() => {
    const timer = setInterval(() => !document.hidden && reload(), 10_000);
    return () => clearInterval(timer);
  }, [reload]);

  async function change(sale: Sale, by: 1 | -1) {
    const set = (update: (quantity: number) => number) =>
      setItems((current) =>
        current.map((item) =>
          item.id === sale.item.id
            ? { ...item, item_stock: item.item_stock.map((row) => (row.option === sale.option ? { ...row, quantity: update(row.quantity) } : row)) }
            : item,
        ),
      );
    // Shown at once, then put right by the database's answer.
    set((quantity) => Math.max(0, quantity + by));
    setError("");
    setLast(by === -1 ? sale : null);
    try {
      const remaining = await ask(database.rpc("change_stock", { target: sale.item.id, choice: sale.option, change: by }));
      set(() => remaining);
    } catch (problem) {
      setLast(null);
      setError(explain(problem));
      reload();
    }
  }

  // Sold out items go to the end, out of the way.
  const shown = items.filter((item) => !item.hidden && !item.blocked).sort((a, b) => Number(left(a) === 0) - Number(left(b) === 0));

  return (
    <div className="py-5 pb-28">
      <div className="flex items-center justify-between gap-3">
        <h1 className="heading">Live screen</h1>
        <div className="flex gap-2">
          <Link href="/sell/item?from=live" className="button h-12 px-5">
            <Icon name="sell" className="mr-1 size-5" />
            Add
          </Link>
          <Link href="/sell" className="flex h-12 items-center rounded-full border border-line px-5 font-semibold hover:border-ink">
            Done
          </Link>
        </div>
      </div>
      <p className="mt-1 text-muted">Tap Sold when you sell one outside Beavance, so nobody else can buy it.</p>
      {shown.length === 0 && <p className="mt-6 rounded-lg bg-mist px-6 py-12 text-center text-lg">Add an item and it shows here.</p>}
      <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {shown.map((item) => (
          <li key={item.id} className="flex flex-col overflow-hidden rounded-lg border border-line">
            <div className={`relative aspect-square bg-mist ${left(item) === 0 ? "opacity-45" : ""}`}>
              <Photo name={item.photos[0]} alt="" sizes="(min-width: 768px) 260px, 48vw" />
              <span className="absolute left-2 top-2 rounded-sm bg-white px-2 py-0.5 text-sm font-bold">
                {left(item) === 0 ? "Sold out" : `${left(item)} left`}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-2.5">
              <p className="truncate font-medium">{item.name}</p>
              <p className="mb-2 font-semibold text-palm">{formatCedi(item.price)}</p>
              <div className="mt-auto space-y-1.5">
                {item.item_stock.map(({ option, quantity }) => (
                  <button
                    key={option}
                    type="button"
                    disabled={quantity === 0}
                    aria-label={`Mark one ${describe({ item, option })} as sold`}
                    onClick={() => change({ item, option }, -1)}
                    className="flex h-13 w-full cursor-pointer items-center justify-center rounded-md bg-ink px-3 text-lg font-semibold text-white hover:bg-palm active:bg-palm disabled:cursor-default disabled:bg-mist disabled:text-muted"
                  >
                    {option ? (
                      <span className="flex w-full items-center justify-between gap-2">
                        <span className="truncate">{option}</span>
                        <span className="shrink-0 text-base">{quantity === 0 ? "None" : `Sold (${quantity})`}</span>
                      </span>
                    ) : quantity === 0 ? (
                      "None left"
                    ) : (
                      "Sold"
                    )}
                  </button>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div role="status" className="fixed inset-x-0 bottom-0 z-20 p-3">
        {(last || error) && (
          <div className="mx-auto flex max-w-md items-center justify-between gap-3 rounded-lg bg-ink py-2 pl-4 pr-2 text-white [--focus:var(--color-white)]">
            <span className="min-w-0 truncate font-medium">{error || (last && `${describe(last)} sold`)}</span>
            {last && (
              <button
                type="button"
                onClick={() => change(last, 1)}
                className="h-12 shrink-0 cursor-pointer rounded-md bg-white px-5 font-semibold text-ink"
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
