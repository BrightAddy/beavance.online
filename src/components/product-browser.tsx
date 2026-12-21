"use client";

import { useState } from "react";
import { categories, formatCedi, products, type Category } from "@/lib/products";
import { useSearch } from "./search-context";

const filters = ["All", ...categories] as const;

export function ProductBrowser() {
  const { query, setQuery } = useSearch();
  const [filter, setFilter] = useState<"All" | Category>("All");

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const visible = products.filter((product) => {
    const text = `${product.name} ${product.detail} ${product.category}`.toLowerCase();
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
            className="h-11 shrink-0 cursor-pointer rounded-lg border border-line px-4 text-[0.9375rem] font-medium hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
          >
            {name}
          </button>
        ))}
      </div>

      <p role="status" className="sr-only">
        {visible.length} {visible.length === 1 ? "product" : "products"} shown
      </p>

      {visible.length > 0 ? (
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4 lg:gap-y-12">
          {visible.map((product) => (
            <li key={product.slug}>
              <img
                src={`/products/${product.slug}.svg`}
                alt=""
                width={400}
                height={400}
                loading="lazy"
                className="aspect-square w-full rounded-2xl"
              />
              <h3 className="mt-3 font-medium leading-snug">{product.name}</h3>
              <p className="mt-0.5 text-sm text-muted">{product.detail}</p>
              <p className="mt-2 text-lg font-semibold">{formatCedi(product.price)}</p>
              <p className="text-sm text-muted">Shown on {product.shownOn}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 rounded-2xl bg-mist px-6 py-14 text-center">
          <p className="text-lg font-medium">No products match your search</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("All");
            }}
            className="mt-4 h-11 cursor-pointer rounded-lg bg-pine px-5 font-medium text-white hover:bg-pine-deep"
          >
            Show all products
          </button>
        </div>
      )}
    </>
  );
}
