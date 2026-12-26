"use client";

import { withSponsored } from "@/lib/ads";
import type { Product } from "@/lib/catalogue";
import { CategoryChips } from "./category-chips";
import { Icon } from "./icons";
import { ProductGrid } from "./product-grid";
import { feedStep, useShop } from "./shop-context";

/** The long mixed list on the homepage. Categories change it in place. */
export function ProductFeed({ products }: { products: Product[] }) {
  const { feedFilter: filter, feedLimit: limit, setFeed } = useShop();
  const items = withSponsored(filter === "All" ? products : products.filter((product) => product.category === filter));

  return (
    <>
      <div className="mb-4 lg:mb-6 lg:flex lg:justify-center">
        <CategoryChips
          value={filter}
          onChange={(value) => setFeed(value, feedStep)}
        />
      </div>
      <ProductGrid products={items.slice(0, limit)} showStore showAds />
      {items.length > limit && (
        <div className="mt-8 text-center">
          <button type="button" onClick={() => setFeed(filter, limit + feedStep)} className="button min-w-60">
            See more
            <Icon name="down" className="ml-2 size-4" />
          </button>
        </div>
      )}
    </>
  );
}
