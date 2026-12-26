"use client";

import Link from "next/link";
import { storeAddress, type Store } from "@/lib/catalogue";
import { useCatalogue } from "./catalogue-context";
import { Photo } from "./photo";

/** A store at a glance: what it sells, where it is and a way in. */
export function StoreCard({ store }: { store: Store }) {
  const items = useCatalogue().getStoreProducts(store.slug);

  return (
    <Link href={`/${store.slug}`} className="group block overflow-hidden rounded-lg border border-line hover:border-ink">
      <span className="grid grid-cols-3 gap-0.5" aria-hidden="true">
        {items.slice(0, 3).map((product) => (
          <span key={product.slug} className="aspect-square overflow-hidden bg-mist">
            <Photo name={product.photos[0]} alt="" sizes="(min-width: 640px) 160px, 30vw" className="zoom" />
          </span>
        ))}
      </span>
      <span className="flex items-center gap-3 p-3.5">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg font-semibold leading-tight">{store.name}</span>
          <span className="block truncate text-sm text-muted">
            {storeAddress(store)}, {items.length} {items.length === 1 ? "item" : "items"}
          </span>
        </span>
        <span className="shrink-0 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white group-hover:bg-palm">Visit</span>
      </span>
    </Link>
  );
}
