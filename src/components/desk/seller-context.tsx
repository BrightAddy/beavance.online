"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ask, database, explain, readItems, type SellerItem, type SellerStore } from "@/lib/seller/database";
import { PinGate } from "./pin";
import { Loading, LoadFailed } from "./states";
import { StoreForm } from "./store-form";
import { useAccount } from "./use-account";
import { Welcome } from "./welcome";

type Seller = {
  store: SellerStore;
  items: SellerItem[];
  setItems: React.Dispatch<React.SetStateAction<SellerItem[]>>;
  reload: () => Promise<void>;
};

const SellerContext = createContext<Seller | null>(null);

/** Shows its pages once the person is signed in and has a store. Before that, it takes them through both. */
export function SellerGate({ children }: { children: React.ReactNode }) {
  const account = useAccount();
  const owner = account?.id;
  /** undefined until read, null if they have not opened a store yet. */
  const [store, setStore] = useState<SellerStore | null>();
  const [items, setItems] = useState<SellerItem[]>([]);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!owner) return;
    try {
      const found = await ask(database.from("shops").select("*, shop_delivery(area, fee)").order("position", { referencedTable: "shop_delivery" }).eq("owner", owner).maybeSingle<SellerStore>());
      setItems(found ? await readItems(found.id) : []);
      setStore(found);
      setError("");
    } catch (problem) {
      setError(explain(problem));
    }
  }, [owner]);

  useEffect(() => {
    setStore(undefined);
    reload();
  }, [reload]);

  if (account === null) return <Welcome />;
  if (error && !store) return <LoadFailed message={error} onRetry={reload} />;
  if (!account || store === undefined) return <Loading />;
  return (
    <PinGate key={account.id}>
      {store === null ? (
        <StoreForm onSaved={reload} />
      ) : (
        <SellerContext value={{ store, items, setItems, reload }}>{children}</SellerContext>
      )}
    </PinGate>
  );
}

export function useSeller() {
  const seller = useContext(SellerContext);
  if (!seller) throw new Error("useSeller must be used inside SellerGate");
  return seller;
}
