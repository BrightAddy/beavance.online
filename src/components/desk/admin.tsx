"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/photo";
import { formatCedi, storeAddress } from "@/lib/catalogue";
import { ask, database, explain, readItems, type Payout, type SellerItem, type SellerStore, type StoreStatus } from "@/lib/seller/database";
import { storePages } from "@/lib/pages";
import { pageName } from "@/lib/seller/page-link";
import { readablePhone } from "@/lib/phone";
import { ErrorLine, input } from "./fields";
import { needsCheck, PayoutCheck } from "./payout-check";
import { PinGate } from "./pin";
import { SignIn } from "./sign-in";
import { Loading, LoadFailed } from "./states";
import { useAccount } from "./use-account";

export type SellerDetails = { user_id: string; name: string; phone: string; commission_percent: number };

export type Listing = { store: SellerStore; seller: SellerDetails | undefined; payout: Payout };

const statusNames: Record<StoreStatus, string> = { pending: "Waiting", approved: "Open", refused: "Refused", paused: "Paused" };

/** Shows its pages to the admin only, once they have given their PIN. */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const account = useAccount();
  const [allowed, setAllowed] = useState<boolean>();
  const [error, setError] = useState("");
  const id = account?.id;

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setAllowed(Boolean(await ask(database.rpc("am_i_admin"))));
      setError("");
    } catch (problem) {
      setError(explain(problem));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (account === null) {
    return (
      <div className="mx-auto max-w-md py-12">
        <h1 className="heading mb-6">Beavance control page</h1>
        <SignIn />
      </div>
    );
  }
  if (error) return <LoadFailed message={error} onRetry={load} />;
  if (!account || allowed === undefined) return <Loading />;
  if (!allowed) {
    return (
      <div className="py-24 text-center">
        <h1 className="heading">This page is only for Beavance</h1>
        <button type="button" onClick={() => database.auth.signOut({ scope: "local" })} className="button mt-6">
          Sign out
        </button>
      </div>
    );
  }
  return (
    <PinGate key={account.id}>{children}</PinGate>
  );
}

export function Stores() {
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [stores, sellers, payouts] = await Promise.all([
        ask(database.from("shops").select().order("created_at", { ascending: false }).returns<SellerStore[]>()),
        ask(database.from("sellers").select().returns<SellerDetails[]>()),
        ask(database.rpc("all_payouts")) as Promise<Record<string, Payout>>,
      ]);
      const byOwner = new Map(sellers?.map((seller) => [seller.user_id, seller]));
      const none: Payout = { account: null, waiting: null, card: null };
      setListings((stores ?? []).map((store) => ({ store, seller: byOwner.get(store.owner), payout: payouts[store.id] ?? none })));
      setError("");
    } catch (problem) {
      setError(explain(problem));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error && !listings) return <LoadFailed message={error} onRetry={load} />;
  if (!listings) return <Loading />;

  const payouts = listings.filter(({ payout }) => needsCheck(payout));
  const waiting = listings.filter(({ store }) => store.status === "pending").reverse();
  const others = listings.filter(({ store }) => store.status !== "pending");

  return (
    <div className="py-6 md:py-10">
      <nav aria-label="Control page" className="mb-8 grid gap-3 sm:grid-cols-2">
        {[
          { href: "/admin/problems", label: "Problems with orders" },
          { href: "/admin/payouts", label: "Pay sellers" },
          { href: "/admin/delivery", label: "Delivery prices" },
        ].map(({ href, label }) => (
          <Link key={href} href={href} className="flex items-center justify-between rounded-lg border border-line p-4 text-lg font-semibold hover:border-ink">
            {label}
            <Icon name="right" className="size-5" />
          </Link>
        ))}
      </nav>
      <h1 className="heading">New stores to check ({waiting.length})</h1>
      <ErrorLine>{error}</ErrorLine>
      {waiting.length === 0 && <p className="mt-3 rounded-lg bg-mist px-6 py-10 text-center text-lg">Nobody is waiting.</p>}
      <ul className="mt-4 space-y-4">
        {waiting.map((listing) => (
          <StoreRow key={listing.store.id} {...listing} onChanged={load} open />
        ))}
      </ul>
      {payouts.length > 0 && (
        <>
          <h2 className="mt-12 text-2xl font-semibold tracking-tight">Payouts to check ({payouts.length})</h2>
          <ul className="mt-4 space-y-4">
            {payouts.map((listing) => (
              <PayoutCheck key={listing.store.id} {...listing} onChanged={load} />
            ))}
          </ul>
        </>
      )}
      {others.length > 0 && (
        <>
          <h2 className="mt-12 text-2xl font-semibold tracking-tight">All other stores ({others.length})</h2>
          <ul className="mt-4 space-y-3">
            {others.map((listing) => (
              <StoreRow key={listing.store.id} {...listing} onChanged={load} />
            ))}
          </ul>
        </>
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

function StoreRow({ store, seller, payout, onChanged, open: startOpen = false }: Listing & { onChanged: () => Promise<void>; open?: boolean }) {
  const pages = storePages(store);
  const [open, setOpen] = useState(startOpen);
  const [items, setItems] = useState<SellerItem[] | null>(null);
  /** Set while writing why a store is being refused or paused. */
  const [stopping, setStopping] = useState<"refused" | "paused" | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const readStock = useCallback(() => readItems(store.id).then(setItems, (problem) => setError(explain(problem))), [store.id]);

  useEffect(() => {
    if (open) readStock();
  }, [open, readStock]);

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (problem) {
      setError(explain(problem));
    }
    setBusy(false);
  }

  const review = (new_status: StoreStatus) =>
    run(async () => {
      await ask(database.rpc("review_shop", { target: store.id, new_status, new_note: note }));
      setStopping(null);
      setNote("");
      await onChanged();
    });

  const plain = "h-12 cursor-pointer rounded-full border border-line px-6 font-semibold hover:border-ink disabled:opacity-60";

  return (
    <li className="rounded-lg border border-line p-4 md:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-xl font-semibold leading-tight">{store.name}</h3>
          <p className="mt-0.5 text-muted">
            {store.category}, {storeAddress({ ...store, area: store.area ?? undefined })}
          </p>
        </div>
        {!startOpen && (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="flex h-11 shrink-0 cursor-pointer items-center gap-2 font-medium"
          >
            <span className={`rounded-sm px-2 py-0.5 text-sm font-semibold ${store.status === "approved" ? "bg-palm text-white" : "bg-mist"}`}>
              {statusNames[store.status]}
            </span>
            <span className="underline underline-offset-4">{open ? "Close" : "Manage"}</span>
          </button>
        )}
      </div>
      {open && (
        <div className="mt-3 space-y-4">
          {store.about && <p>{store.about}</p>}
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
            <dt className="text-muted">Seller</dt>
            <dd className="font-medium">
              {seller?.name}
              {seller && (
                <>
                  ,{" "}
                  <a href={`tel:+${seller.phone}`} className="underline underline-offset-4">
                    {readablePhone(seller.phone)}
                  </a>
                </>
              )}
            </dd>
            <dt className="text-muted">{pages.length > 1 ? "Their pages" : "Their page"}</dt>
            <dd className="min-w-0 space-y-1">
              {pages.map(({ platform, url }) => (
                <a key={platform} href={url} target="_blank" rel="noopener noreferrer" className="block truncate font-medium underline underline-offset-4">
                  {pageName(platform, url).replace("https://", "")} on {platform}
                </a>
              ))}
              {pages.length === 0 && <span className="font-medium">None. Call the seller to check the store.</span>}
            </dd>
            <dt className="text-muted">Paid to</dt>
            <dd className="font-medium">
              {payout.account ? `${readablePhone(payout.account.number)} (${payout.account.network}), ${payout.account.holder}` : "No number yet"}
              {payout.account && !(payout.card?.status === "approved" && payout.account.checked) && ". Not checked, so not paid yet"}
            </dd>
            <dt className="text-muted">Store link</dt>
            <dd className="font-medium">beavance.online/{store.slug}</dd>
          </dl>
          {store.note && <p className="rounded-md bg-mist p-3">You told them: “{store.note}”</p>}

          {items && items.length === 0 && <p className="text-muted">No items added yet.</p>}
          {items && items.length > 0 && (
            <ul className="flex gap-3 overflow-x-auto pb-1">
              {items.map((item) => (
                <li key={item.id} className="w-32 shrink-0 text-sm">
                  <span className={`block aspect-square overflow-hidden rounded-md bg-mist ${item.blocked ? "opacity-45" : ""}`}>
                    <Photo name={item.photos[0]} alt="" sizes="128px" />
                  </span>
                  <span className="mt-1 block truncate">{item.name}</span>
                  <span className="block font-semibold text-palm">{formatCedi(item.price)}</span>
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`${item.blocked ? "Put back" : "Take down"} ${item.name}`}
                    onClick={() =>
                      run(async () => {
                        await ask(database.rpc("set_item_blocked", { target: item.id, block: !item.blocked }));
                        await readStock();
                      })
                    }
                    className="h-11 cursor-pointer font-medium underline underline-offset-4"
                  >
                    {item.blocked ? "Put back" : "Take down"}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <ErrorLine>{error}</ErrorLine>
          {stopping ? (
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                review(stopping);
              }}
            >
              <label className="block font-medium">
                Tell the seller why
                <textarea
                  required
                  autoFocus
                  rows={2}
                  maxLength={300}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className={`${input} mt-1.5 h-auto py-3 font-normal`}
                />
              </label>
              <div className="flex gap-2">
                <button type="submit" disabled={busy} className="button bg-alert hover:bg-ink disabled:opacity-60">
                  {stopping === "refused" ? "Refuse store" : "Pause store"}
                </button>
                <button type="button" onClick={() => setStopping(null)} className={plain}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap gap-2">
              {store.status !== "approved" && (
                <button type="button" disabled={busy} onClick={() => review("approved")} className="button px-8 disabled:opacity-60">
                  {store.status === "paused" ? "Open again" : "Approve"}
                </button>
              )}
              {store.status === "pending" && (
                <button type="button" disabled={busy} onClick={() => setStopping("refused")} className={plain}>
                  Refuse
                </button>
              )}
              {store.status === "approved" && (
                <button type="button" disabled={busy} onClick={() => setStopping("paused")} className={plain}>
                  Pause store
                </button>
              )}
              <ResetPin store={store} run={run} busy={busy} className={plain} />
            </div>
          )}
        </div>
      )}
    </li>
  );
}

/** Asks once more first, because a thief could be the one asking. */
function ResetPin({
  store,
  run,
  busy,
  className,
}: {
  store: SellerStore;
  run: (work: () => Promise<unknown>) => Promise<void>;
  busy: boolean;
  className: string;
}) {
  const [step, setStep] = useState<"start" | "sure" | "done">("start");
  if (step === "done") return <p className="flex h-12 items-center font-medium">PIN cleared. They make a new one next time.</p>;
  if (step === "start") {
    return (
      <button type="button" onClick={() => setStep("sure")} className={className}>
        Seller forgot PIN
      </button>
    );
  }
  return (
    <div className="w-full rounded-md bg-mist p-4">
      <p className="font-medium">Call the seller on the number above first, and make sure it is really them.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            run(async () => {
              await ask(database.rpc("reset_pin", { target: store.id }));
              setStep("done");
            })
          }
          className="button bg-alert hover:bg-ink disabled:opacity-60"
        >
          Clear their PIN
        </button>
        <button type="button" onClick={() => setStep("start")} className={className}>
          Cancel
        </button>
      </div>
    </div>
  );
}
