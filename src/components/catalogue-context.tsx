"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useMemo } from "react";
import { buildCatalogue, type Catalogue, type Product, type Store } from "@/lib/catalogue";
import { sellingOpen } from "@/lib/database";

const CatalogueContext = createContext<Catalogue | null>(null);

/** Shares the stores and items with every shopping page. */
export function CatalogueProvider({ stores, products, children }: { stores: Store[]; products: Product[]; children: React.ReactNode }) {
  const router = useRouter();
  const catalogue = useMemo(() => buildCatalogue(stores, products), [stores, products]);

  // Someone coming back to the tab, from a live for example, sees what is on sale now.
  useEffect(() => {
    if (!sellingOpen) return;
    let left = Date.now();
    const onVisibility = () => {
      if (document.hidden) left = Date.now();
      else if (Date.now() - left > 30_000) router.refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [router]);

  return <CatalogueContext value={catalogue}>{children}</CatalogueContext>;
}

export function useCatalogue() {
  const catalogue = useContext(CatalogueContext);
  if (!catalogue) throw new Error("useCatalogue must be used inside CatalogueProvider");
  return catalogue;
}
