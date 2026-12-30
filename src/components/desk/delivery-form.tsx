"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatCedi, storeAddress } from "@/lib/catalogue";
import type { DeliveryRate } from "@/lib/place";
import { ask, database, explain } from "@/lib/seller/database";
import { Choices, ErrorLine, Field, input } from "./fields";
import { useSeller } from "./seller-context";
import { Loading, LoadFailed } from "./states";

const readUsual = async () => (await ask(database.from("delivery_rate").select("start, per_km, most, lowest, highest").single<DeliveryRate>())) as DeliveryRate;

/** The rate for every seller who has not set their own. */
function useUsualRate() {
  const [usual, setUsual] = useState<DeliveryRate>();
  const [error, setError] = useState("");
  const load = () => {
    setError("");
    readUsual().then(setUsual, (problem) => setError(explain(problem)));
  };
  useEffect(load, []);
  return { usual, waiting: error ? <LoadFailed message={error} onRetry={load} /> : <Loading /> };
}

const money = /^\d{1,4}(\.\d{1,2})?$/;
const cost = (fee: number) => (fee === 0 ? "Free" : formatCedi(Math.round(fee)));

/** The prices a seller can pick from: even steps through the range, and always both ends. */
function choices({ lowest, highest }: DeliveryRate, picked: number) {
  const step = [10, 20, 50, 100].find((size) => (highest - lowest) / size <= 8) ?? highest - lowest;
  const prices = new Set([highest, picked]);
  for (let price = lowest; price < highest; price += step) prices.add(price);
  return [...prices].sort((a, b) => a - b);
}

/** The seller's own fees. They work without the seller doing anything here. */
export function DeliveryForm() {
  const { usual, waiting } = useUsualRate();
  return usual ? <OwnRate usual={usual} /> : waiting;
}

function OwnRate({ usual }: { usual: DeliveryRate }) {
  const router = useRouter();
  const { store, reload } = useSeller();
  const [far, setFar] = useState(Math.min(Math.max(store.fee_most ?? usual.most, usual.lowest), usual.highest));
  const [near, setNear] = useState({ start: String(store.fee_start ?? usual.start), per_km: String(store.fee_per_km ?? usual.per_km) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [start, perKm] = [Number(near.start) || 0, Number(near.per_km) || 0];

  async function save() {
    setBusy(true);
    setError("");
    try {
      // A price left as it was goes on following Beavance's.
      const ownNear = start !== usual.start || perKm !== usual.per_km;
      await ask(
        database.rpc("save_delivery_rate", {
          new_start: ownNear ? start : null,
          new_per_km: ownNear ? perKm : null,
          new_most: far === usual.most ? null : far,
        }),
      );
      await reload();
      router.push("/sell");
    } catch (problem) {
      setError(explain(problem));
      setBusy(false);
    }
  }

  return (
    <form
      className="mx-auto max-w-xl space-y-7 py-8 md:py-12"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div>
        <h1 className="heading">Delivery fees</h1>
        <p className="mt-2 text-muted">Shoppers pay the fee with their order, and it all goes to you.</p>
        <div className="mt-5 flex items-center justify-between gap-3 rounded-lg bg-mist p-4">
          <p>
            <span className="block text-sm text-muted">You send from</span>
            <span className="font-semibold">{store.place ? storeAddress({ city: store.city, area: store.area ?? undefined }) : "Not set yet"}</span>
          </p>
          <Link href="/sell/store" className="flex h-11 items-center font-medium underline underline-offset-4">
            {store.place ? "Change" : "Set it"}
          </Link>
        </div>
      </div>
      <div>
        <Choices
          label="Your price to other regions, in GH₵"
          values={choices(usual, far).map(String)}
          value={String(far)}
          onChange={(price) => setFar(Number(price))}
        />
        <p className="mt-2 text-sm text-muted">Pick what covers your bus or courier. No shopper pays more than this.</p>
      </div>
      <section aria-labelledby="nearby">
        <h2 id="nearby" className="font-medium">
          Nearby deliveries
        </h2>
        <p className="mt-0.5 text-sm text-muted">We work these out from how far the shopper is.</p>
        <Examples start={start} perKm={perKm} most={far} />
        <details className="mt-2">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4">Use my own nearby prices</summary>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <Money label="Starting price" value={near.start} onChange={(value) => setNear({ ...near, start: value })} />
            <Money label="For each km" value={near.per_km} onChange={(value) => setNear({ ...near, per_km: value })} />
          </div>
          <p className="mt-2 text-sm text-muted">Put 0 in both to deliver free everywhere.</p>
        </details>
      </section>
      <ErrorLine>{error}</ErrorLine>
      <button type="submit" disabled={busy} className="button h-14 w-full text-lg disabled:opacity-60">
        {busy ? "Saving" : "Save"}
      </button>
    </form>
  );
}

/** Where the admin changes the usual rate, and the range sellers pick from. */
export function UsualRate() {
  const { usual, waiting } = useUsualRate();
  return usual ? <UsualRateForm usual={usual} /> : waiting;
}

function UsualRateForm({ usual }: { usual: DeliveryRate }) {
  const [typed, setTyped] = useState({
    start: String(usual.start),
    per_km: String(usual.per_km),
    lowest: String(usual.lowest),
    most: String(usual.most),
    highest: String(usual.highest),
  });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const box = (key: keyof typeof typed, label: string) => (
    <Money
      label={label}
      value={typed[key]}
      onChange={(value) => {
        setTyped({ ...typed, [key]: value });
        setSaved(false);
      }}
    />
  );

  async function save() {
    setBusy(true);
    setError("");
    try {
      await ask(
        database.rpc("save_usual_rate", {
          new_start: Number(typed.start),
          new_per_km: Number(typed.per_km),
          new_most: Number(typed.most),
          new_lowest: Number(typed.lowest),
          new_highest: Number(typed.highest),
        }),
      );
      setSaved(true);
    } catch (problem) {
      setError(explain(problem));
    }
    setBusy(false);
  }

  return (
    <form
      className="mx-auto max-w-xl space-y-7 py-6 md:py-10"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <h1 className="heading">Delivery prices</h1>
          <Link href="/admin" className="flex h-11 items-center font-medium underline underline-offset-4">
            Back to stores
          </Link>
        </div>
        <p className="mt-2 text-muted">For every store, unless the seller picks their own. A change counts for new orders straight away.</p>
      </div>
      <section aria-labelledby="near">
        <h2 id="near" className="mb-3 text-xl font-semibold">
          Nearby deliveries
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {box("start", "Starting price")}
          {box("per_km", "For each km")}
        </div>
        <Examples start={Number(typed.start) || 0} perKm={Number(typed.per_km) || 0} most={Number(typed.most) || 0} />
      </section>
      <section aria-labelledby="far">
        <h2 id="far" className="text-xl font-semibold">
          Other regions
        </h2>
        <p className="mb-3 mt-1 text-muted">Sellers pick a price from the lowest to the highest. The usual one counts until they do.</p>
        <div className="grid grid-cols-3 gap-3">
          {box("lowest", "Lowest")}
          {box("most", "Usual")}
          {box("highest", "Highest")}
        </div>
      </section>
      <ErrorLine>{error}</ErrorLine>
      <div>
        <button type="submit" disabled={busy} className="button h-14 w-full text-lg disabled:opacity-60">
          {busy ? "Saving" : "Save"}
        </button>
        <p role="status" className="mt-3 text-center font-medium text-palm">
          {saved && "Saved"}
        </p>
      </div>
    </form>
  );
}

function Money({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <Field label={label}>
      {(props) => (
        <span className="relative block">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">GH₵</span>
          <input
            {...props}
            required
            inputMode="decimal"
            pattern={money.source}
            title="A number such as 20"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className={`${input} pl-13 pr-2`}
          />
        </span>
      )}
    </Field>
  );
}

/** What the prices mean. The database works out the real fees. */
function Examples({ start, perKm, most }: { start: number; perKm: number; most: number }) {
  return (
    <dl aria-label="What shoppers pay" className="mt-3 grid grid-cols-3 rounded-lg border border-line py-3 text-center">
      {[
        { name: "Same area", km: 0 },
        { name: "5 km", km: 5 },
        { name: "15 km", km: 15 },
      ].map(({ name, km }) => (
        <div key={name}>
          <dt className="text-sm text-muted">{name}</dt>
          <dd className="text-lg font-semibold">{cost(Math.min(start + perKm * km, most))}</dd>
        </div>
      ))}
    </dl>
  );
}
