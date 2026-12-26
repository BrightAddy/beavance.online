"use client";

import { useState } from "react";
import { useCatalogue } from "@/components/catalogue-context";
import { Icon } from "@/components/icons";
import { StoreCard } from "@/components/store-card";
import { matchesQuery, storeAddress } from "@/lib/catalogue";

export function StoresView() {
  const { stores } = useCatalogue();
  const [query, setQuery] = useState("");
  const visible = stores.filter((store) => matchesQuery(query.trim(), store.name, store.category, storeAddress(store)));

  return (
    <main className="shell min-h-[70svh] pb-14 pt-6 lg:pb-24 lg:pt-10">
      <h1 className="heading">Stores</h1>
      <div className="relative my-4 max-w-xl lg:my-6">
        <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2" />
        <input
          type="search"
          aria-label="Find a store by name or area"
          placeholder="Store name or area"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-12 w-full rounded-full bg-mist pl-12 pr-4 text-base placeholder:text-muted"
        />
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {visible.map((store) => (
          <li key={store.slug}>
            <StoreCard store={store} />
          </li>
        ))}
      </ul>
      <p role="status" className="mt-6 text-lg empty:hidden">
        {visible.length === 0 && "No store matches that yet."}
      </p>
    </main>
  );
}
