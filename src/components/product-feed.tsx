"use client";

import { useState } from "react";
import { withSponsored } from "@/lib/ads";
import type { Product } from "@/lib/catalogue";
import { CategoryChips } from "./category-chips";
import { Icon } from "./icons";
import { ProductGrid } from "./product-grid";
import type { Filter } from "./shop-context";

/** Divides evenly into rows at every screen width but one. */
const step = 18;

/** The long mixed list on the homepage. Categories change it in place. */
export function ProductFeed({ products }: { products: Product[] }) {
  const [filter, setFilter] = useState<Filter>("All");
  const [limit, setLimit] = useState(step);
  const items = withSponsored(filter === "All" ? products : products.filter((product) => product.category === filter));

  return (
    <>
      <div className="mb-4 lg:mb-6 lg:flex lg:justify-center">
        <CategoryChips
          value={filter}
          onChange={(value) => {
            setFilter(value);
            setLimit(step);
          }}
        />
      </div>
      <ProductGrid products={items.slice(0, limit)} showStore showAds />
      {items.length > limit && (
        <div className="mt-8 text-center">
          <button type="button" onClick={() => setLimit(limit + step)} className="button min-w-60">
            See more
            <Icon name="down" className="ml-2 size-4" />
          </button>
        </div>
      )}
    </>
  );
}
