"use client";

import { useState } from "react";
import { AreaSelect } from "@/components/area-select";
import { CategoryChips } from "@/components/category-chips";
import { PillSelect } from "@/components/pill-select";
import { ProductGrid } from "@/components/product-grid";
import { useShop } from "@/components/shop-context";
import { StoreCard } from "@/components/store-card";
import { withSponsored } from "@/lib/ads";
import { getStore, matchesQuery, mixedProducts, storeAddress, storePlace, stores } from "@/lib/catalogue";

type Sort = "picked" | "low" | "high";

export function ShopView() {
  const [sort, setSort] = useState<Sort>("picked");
  const { query, setQuery, filter, setFilter, place, setPlace } = useShop();
  const search = query.trim();

  const items = mixedProducts.filter((product) => {
    const store = getStore(product.storeSlug)!;
    return (
      (filter === "All" || product.category === filter) &&
      (!place || storePlace(store) === place) &&
      matchesQuery(search, product.name, product.category, product.description, store.name, storeAddress(store))
    );
  });
  // Someone sorting by price wants the true order, so paid places only apply to the mixed list.
  const list =
    sort === "picked" ? withSponsored(items) : [...items].sort((a, b) => (sort === "low" ? a.price - b.price : b.price - a.price));
  // Stores only join the results when someone types, since that is how a shopper looks for one.
  const foundStores = search
    ? stores.filter(
        (store) => (!place || storePlace(store) === place) && matchesQuery(search, store.name, store.category, storeAddress(store)),
      )
    : [];

  const title = search ? `“${search}”` : filter === "All" ? "All products" : filter;

  return (
    <main className="shell min-h-[70svh] pb-14 pt-3 lg:pb-24 lg:pt-5">
      <div className="hidden lg:block">
        <CategoryChips value={filter} onChange={setFilter} />
      </div>
      <div className="mb-4 mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 lg:mb-6 lg:mt-6">
        <h1 className="heading min-w-0 truncate">{title}</h1>
        <div className="flex gap-2">
          <PillSelect label="Sort by" value={sort} onChange={(value) => setSort(value as Sort)}>
            <option value="picked">Mixed</option>
            <option value="low">Lowest price</option>
            <option value="high">Highest price</option>
          </PillSelect>
          <AreaSelect />
        </div>
      </div>
      <p role="status" className="sr-only">
        {items.length} {items.length === 1 ? "item" : "items"} and {foundStores.length} {foundStores.length === 1 ? "store" : "stores"} found
      </p>
      {foundStores.length > 0 && (
        <section aria-labelledby="found-stores" className="mb-9">
          <h2 id="found-stores" className="mb-3 text-lg font-semibold">
            Stores
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {foundStores.map((store) => (
              <li key={store.slug}>
                <StoreCard store={store} />
              </li>
            ))}
          </ul>
          {items.length > 0 && <h2 className="mt-9 text-lg font-semibold">Products</h2>}
        </section>
      )}
      {items.length > 0 && <ProductGrid products={list} showStore showAds={sort === "picked"} first />}
      {items.length === 0 && foundStores.length === 0 && (
        <div className="rounded-lg bg-mist px-6 py-20 text-center">
          <p className="font-display text-2xl font-semibold">Nothing matches that yet</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("All");
              setPlace("");
            }}
            className="button mt-6"
          >
            Show all products
          </button>
        </div>
      )}
    </main>
  );
}
