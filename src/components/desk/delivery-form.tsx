"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { ask, database, explain } from "@/lib/seller/database";
import { ErrorLine, input } from "./fields";
import { useSeller } from "./seller-context";

type Line = { key: string; area: string; fee: string };

const line = (area = "", fee = ""): Line => ({ key: crypto.randomUUID(), area, fee });

/** Where the seller delivers and what they charge for each place. */
export function DeliveryForm() {
  const router = useRouter();
  const { store, reload } = useSeller();
  const [lines, setLines] = useState(() =>
    store.shop_delivery?.length ? store.shop_delivery.map(({ area, fee }) => line(area, String(fee))) : [line(store.area ?? store.city)],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const change = (key: string, update: Partial<Line>) => setLines(lines.map((other) => (other.key === key ? { ...other, ...update } : other)));

  async function save() {
    setBusy(true);
    setError("");
    try {
      await ask(database.rpc("save_delivery", { areas: lines.map(({ area, fee }) => ({ area, fee: Number(fee) })) }));
      await reload();
      router.push("/sell");
    } catch (problem) {
      setError(explain(problem));
      setBusy(false);
    }
  }

  return (
    <form
      className="mx-auto max-w-xl py-8 md:py-12"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <h1 className="heading">Delivery fees</h1>
      <p className="mt-2 text-muted">
        Add each place you deliver to and what you charge. Shoppers pay it with their order. Type 0 if delivery is free.
      </p>
      <div className="mt-6 flex gap-2 pr-13 font-medium" aria-hidden="true">
        <span className="flex-1">Area</span>
        <span className="w-28">Fee</span>
      </div>
      <ul className="mt-1.5 space-y-2">
        {lines.map((entry, index) => (
          <li key={entry.key} className="flex items-center gap-2">
            <input
              required
              minLength={2}
              maxLength={40}
              aria-label={`Area ${index + 1}`}
              placeholder="Such as Osu or Kumasi"
              value={entry.area}
              onChange={(event) => change(entry.key, { area: event.target.value })}
              className={`${input} min-w-0 flex-1`}
            />
            <span className="relative w-28 shrink-0">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">GH₵</span>
              <input
                required
                inputMode="decimal"
                pattern="\d{1,5}(\.\d{1,2})?"
                title="A number such as 20"
                aria-label={`Fee for ${entry.area || `area ${index + 1}`} in cedi`}
                value={entry.fee}
                onChange={(event) => change(entry.key, { fee: event.target.value })}
                className={`${input} pl-13 pr-2`}
              />
            </span>
            <button
              type="button"
              aria-label={`Remove ${entry.area || `area ${index + 1}`}`}
              disabled={lines.length === 1}
              onClick={() => setLines(lines.filter((other) => other !== entry))}
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-md text-muted hover:bg-mist hover:text-ink disabled:invisible"
            >
              <Icon name="trash" className="size-5" />
            </button>
          </li>
        ))}
      </ul>
      {lines.length < 30 && (
        <button type="button" onClick={() => setLines([...lines, line()])} className="mt-1 flex h-12 cursor-pointer items-center gap-1.5 font-semibold text-palm">
          <Icon name="sell" className="size-5" />
          Add another area
        </button>
      )}
      <div className="mt-4 space-y-4">
        <ErrorLine>{error}</ErrorLine>
        <button type="submit" disabled={busy} className="button h-14 w-full text-lg disabled:opacity-60">
          {busy ? "Saving" : "Save"}
        </button>
      </div>
    </form>
  );
}
