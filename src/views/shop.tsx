"use client";

import { ProductGrid } from "@/components/product-grid";
import { SearchBox } from "@/components/search-box";
import { useShop } from "@/components/shop-context";
import { categories, getStore, products } from "@/lib/catalogue";

const filters = ["All", ...categories] as const;

export function ShopView() {
  const { query, setQuery, filter, setFilter } = useShop();

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const visible = products.filter((product) => {
    const store = getStore(product.storeSlug);
    const text = `${product.name} ${product.category} ${store?.name} ${store?.city}`.toLowerCase();
    return (filter === "All" || product.category === filter) && words.every((word) => text.includes(word));
  });

  return (
    <main className="shell min-h-[70svh] pb-14 pt-4 lg:pb-24 lg:pt-12">
      <div className="lg:hidden">
        <SearchBox />
      </div>
      <h1 className="title mt-6 lg:mt-0">{filter === "All" ? "Everything" : filter}</h1>
      <div
        role="group"
        aria-label="Filter by category"
        className="-mx-4 mb-7 mt-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {filters.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={filter === name}
            onClick={() => setFilter(name)}
            className="h-11 shrink-0 cursor-pointer rounded-full border border-line px-5 font-medium hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
          >
            {name}
          </button>
        ))}
      </div>
      <p role="status" className="sr-only">
        {visible.length} {visible.length === 1 ? "item" : "items"} shown
      </p>
      {visible.length > 0 ? (
        <ProductGrid products={visible} showStore />
      ) : (
        <div className="rounded-lg bg-mist px-6 py-20 text-center">
          <p className="font-display text-2xl font-semibold">Nothing matches that yet</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("All");
            }}
            className="button mt-6"
          >
            Show everything
          </button>
        </div>
      )}
    </main>
  );
}
