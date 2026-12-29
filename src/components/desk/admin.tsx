"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/photo";
import { formatCedi, storeAddress } from "@/lib/catalogue";
import { ask, database, explain, readItems, type SellerItem, type SellerStore, type StoreStatus } from "@/lib/seller/database";
import { storePages } from "@/lib/pages";
import { pageName } from "@/lib/seller/page-link";
import { readablePhone } from "@/lib/phone";
import { ErrorLine, input } from "./fields";
import { SignIn } from "./sign-in";
import { Loading, LoadFailed } from "./states";
import { useAccount } from "./use-account";

type SellerDetails = { user_id: string; name: string; phone: string; commission_percent: number };

type Listing = { store: SellerStore; seller: SellerDetails | undefined };

const statusNames: Record<StoreStatus, string> = { pending: "Waiting", approved: "Open", refused: "Refused", paused: "Paused" };

export function Admin() {
  const account = useAccount();
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [allowed, setAllowed] = useState<boolean>();
  const [error, setError] = useState("");
  const id = account?.id;

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const admin = Boolean(await ask(database.rpc("am_i_admin")));
      if (admin) {
        const [stores, sellers] = await Promise.all([
          ask(database.from("shops").select().order("created_at", { ascending: false }).returns<SellerStore[]>()),
          ask(database.from("sellers").select().returns<SellerDetails[]>()),
        ]);
        const byOwner = new Map(sellers?.map((seller) => [seller.user_id, seller]));
        setListings((stores ?? []).map((store) => ({ store, seller: byOwner.get(store.owner) })));
      }
      setAllowed(admin);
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
  if (error && !listings) return <LoadFailed message={error} onRetry={load} />;
  if (allowed === false) {
    return (
      <div className="py-24 text-center">
        <h1 className="heading">This page is only for Beavance</h1>
        <button type="button" onClick={() => database.auth.signOut({ scope: "local" })} className="button mt-6">
          Sign out
        </button>
      </div>
    );
  }
  if (!listings) return <Loading />;

  const waiting = listings.filter(({ store }) => store.status === "pending").reverse();
  const others = listings.filter(({ store }) => store.status !== "pending");

  return (
    <div className="py-6 md:py-10">
      <Link href="/admin/problems" className="mb-8 flex items-center gap-3 rounded-lg border border-line p-4 hover:border-ink">
        <Icon name="orders" />
        <span className="flex-1 text-lg font-semibold">Problems with orders</span>
        <Icon name="right" className="size-5" />
      </Link>
      <h1 className="heading">New stores to check ({waiting.length})</h1>
      <ErrorLine>{error}</ErrorLine>
      {waiting.length === 0 && <p className="mt-3 rounded-lg bg-mist px-6 py-10 text-center text-lg">Nobody is waiting.</p>}
      <ul className="mt-4 space-y-4">
        {waiting.map((listing) => (
          <StoreRow key={listing.store.id} {...listing} onChanged={load} open />
        ))}
      </ul>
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

function StoreRow({ store, seller, onChanged, open: startOpen = false }: Listing & { onChanged: () => Promise<void>; open?: boolean }) {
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
            </div>
          )}
        </div>
      )}
    </li>
  );
}
