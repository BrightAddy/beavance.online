"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatCedi, storeAddress } from "@/lib/catalogue";
import type { DeliveryRate } from "@/lib/place";
import { ask, database, explain } from "@/lib/seller/database";
import { ErrorLine, Field, input } from "./fields";
import { useSeller } from "./seller-context";
import { Loading, LoadFailed } from "./states";

const readUsual = async () => (await ask(database.from("delivery_rate").select("start, per_km, most").single<DeliveryRate>())) as DeliveryRate;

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

/** The seller's own fees. They work without the seller doing anything here. */
export function DeliveryForm() {
  const router = useRouter();
  const { store, reload } = useSeller();
  const { usual, waiting } = useUsualRate();
  if (!usual) return waiting;

  const own = store.fee_start === null ? null : { start: store.fee_start, per_km: store.fee_per_km ?? 0, most: store.fee_most ?? 0 };

  async function save(rate: DeliveryRate | null) {
    await ask(database.rpc("save_delivery_rate", { new_start: rate?.start ?? null, new_per_km: rate?.per_km ?? null, new_most: rate?.most ?? null }));
    await reload();
    router.push("/sell");
  }

  return (
    <div className="mx-auto max-w-xl py-8 md:py-12">
      <h1 className="heading">Delivery fees</h1>
      <p className="mt-2 text-muted">We work out each fee from how far the shopper is. Shoppers pay it with their order, and it all goes to you.</p>
      <div className="mt-5 flex items-center justify-between gap-3 rounded-lg bg-mist p-4">
        <p>
          <span className="block text-sm text-muted">You send from</span>
          <span className="font-semibold">{store.place ? storeAddress({ city: store.city, area: store.area ?? undefined }) : "Not set yet"}</span>
        </p>
        <Link href="/sell/store" className="flex h-11 items-center font-medium underline underline-offset-4">
          {store.place ? "Change" : "Set it"}
        </Link>
      </div>
      <RateForm rate={own ?? usual} onSave={save} />
      {own && <UseUsual usual={usual} onSave={save} />}
    </div>
  );
}

function UseUsual({ usual, onSave }: { usual: DeliveryRate; onSave: (rate: null) => Promise<void> }) {
  const [error, setError] = useState("");
  return (
    <div className="mt-3 text-center">
      <button
        type="button"
        onClick={() => onSave(null).catch((problem) => setError(explain(problem)))}
        className="min-h-11 cursor-pointer font-medium underline underline-offset-4"
      >
        Go back to Beavance’s prices ({formatCedi(usual.start)} and {formatCedi(usual.per_km)} per km)
      </button>
      <ErrorLine>{error}</ErrorLine>
    </div>
  );
}

/** Where the admin changes the usual rate. */
export function UsualRate() {
  const { usual, waiting } = useUsualRate();
  const [saved, setSaved] = useState(false);
  if (!usual) return waiting;
  return (
    <div className="mx-auto max-w-xl py-6 md:py-10">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h1 className="heading">Delivery prices</h1>
        <Link href="/admin" className="flex h-11 items-center font-medium underline underline-offset-4">
          Back to stores
        </Link>
      </div>
      <p className="mt-2 text-muted">Every store uses these prices, unless the seller sets their own. A change counts for new orders straight away.</p>
      <RateForm
        rate={usual}
        onChange={() => setSaved(false)}
        onSave={async (rate) => {
          await ask(database.rpc("save_usual_rate", { new_start: rate.start, new_per_km: rate.per_km, new_most: rate.most }));
          setSaved(true);
        }}
      />
      <p role="status" className="mt-3 text-center font-medium text-palm">
        {saved && "Saved"}
      </p>
    </div>
  );
}

const parts = [
  { key: "start", label: "Starting price", help: "For a trip inside your own area." },
  { key: "per_km", label: "For each km", help: "Added for every kilometre." },
  { key: "most", label: "The most you charge", help: "For far places too, such as another region. Put 0 here to deliver free." },
] as const;

function RateForm({ rate, onSave, onChange }: { rate: DeliveryRate; onSave: (rate: DeliveryRate) => Promise<void>; onChange?: () => void }) {
  const [typed, setTyped] = useState({ start: String(rate.start), per_km: String(rate.per_km), most: String(rate.most) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const wanted = { start: Number(typed.start) || 0, per_km: Number(typed.per_km) || 0, most: Number(typed.most) || 0 };
  // The database works out the real fees. This only shows what the numbers above mean.
  const example = (km: number) => {
    const fee = Math.round(Math.min(wanted.start + wanted.per_km * km, wanted.most));
    return fee === 0 ? "Free" : formatCedi(fee);
  };

  async function save() {
    setBusy(true);
    setError("");
    try {
      await onSave(wanted);
    } catch (problem) {
      setError(explain(problem));
    }
    setBusy(false);
  }

  return (
    <form
      className="mt-6 space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      {parts.map(({ key, label, help }) => (
        <Field key={key} label={label} help={help}>
          {(props) => (
            <span className="relative block">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">GH₵</span>
              <input
                {...props}
                required
                inputMode="decimal"
                pattern="\d{1,4}(\.\d{1,2})?"
                title="A number such as 20"
                value={typed[key]}
                onChange={(event) => {
                  setTyped({ ...typed, [key]: event.target.value });
                  onChange?.();
                }}
                className={`${input} pl-15`}
              />
            </span>
          )}
        </Field>
      ))}
      <dl aria-label="What shoppers pay" className="grid grid-cols-3 rounded-lg border border-line py-3 text-center">
        {[
          { name: "5 km", km: 5 },
          { name: "10 km", km: 10 },
          { name: "Far away", km: 1000 },
        ].map(({ name, km }) => (
          <div key={name}>
            <dt className="text-sm text-muted">{name}</dt>
            <dd className="text-lg font-semibold">{example(km)}</dd>
          </div>
        ))}
      </dl>
      <ErrorLine>{error}</ErrorLine>
      <button type="submit" disabled={busy} className="button h-14 w-full text-lg disabled:opacity-60">
        {busy ? "Saving" : "Save"}
      </button>
    </form>
  );
}
