"use client";

import { categories, products } from "@/lib/products";
import { ProductCard } from "./product-card";
import { useShop } from "./shop-context";

const filters = ["All", ...categories] as const;

export function ProductList() {
  const { query, setQuery, filter, setFilter } = useShop();

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const visible = products.filter((product) => {
    const text = `${product.name} ${product.vendor} ${product.city} ${product.category}`.toLowerCase();
    return (filter === "All" || product.category === filter) && words.every((word) => text.includes(word));
  });

  return (
    <>
      <div
        role="group"
        aria-label="Filter by category"
        className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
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
        {visible.length} {visible.length === 1 ? "product" : "products"} shown
      </p>

      {visible.length > 0 ? (
        <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-y-12">
          {visible.map((product) => (
            <li key={product.slug}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 rounded-md bg-mist px-6 py-20 text-center">
          <p className="font-display text-2xl font-semibold">Nothing matches that yet</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("All");
            }}
            className="button mt-6"
          >
            Show all products
          </button>
        </div>
      )}
    </>
  );
}
