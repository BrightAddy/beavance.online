"use client";

import { AreaSelect } from "@/components/area-select";
import { ProductGrid } from "@/components/product-grid";
import { SearchBox } from "@/components/search-box";
import { useShop } from "@/components/shop-context";
import { StoreCard } from "@/components/store-card";
import { withSponsored } from "@/lib/ads";
import { getStore, matchesQuery, mixedProducts, storeAddress, storePlace, stores } from "@/lib/catalogue";

export function ShopView() {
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
  // Stores only join the results when someone types, since that is how a shopper looks for one.
  const foundStores = search
    ? stores.filter(
        (store) => (!place || storePlace(store) === place) && matchesQuery(search, store.name, store.category, storeAddress(store)),
      )
    : [];

  const title = search ? `“${search}”` : filter === "All" ? "All products" : filter;

  return (
    <main className="shell min-h-[70svh] pb-14 pt-3 lg:pb-24 lg:pt-8">
      <div className="lg:hidden">
        <SearchBox />
      </div>
      <div className="mb-4 mt-4 flex items-center justify-between gap-4 lg:mb-6 lg:mt-0">
        <h1 className="heading min-w-0 truncate">{title}</h1>
        <AreaSelect />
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
      {items.length > 0 && <ProductGrid products={withSponsored(items)} showStore showAds first />}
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
