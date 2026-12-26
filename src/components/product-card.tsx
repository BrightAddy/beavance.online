"use client";

import Link from "next/link";
import { useState } from "react";
import { isSponsored } from "@/lib/ads";
import { isSoldOut, storePlace, type Product } from "@/lib/catalogue";
import { useCatalogue } from "./catalogue-context";
import { Icon } from "./icons";
import { Photo } from "./photo";
import { Price } from "./price";
import { useShop } from "./shop-context";

type Props = {
  product: Product;
  sizes: string;
  showStore?: boolean;
  priority?: boolean;
  /** Labels the item if its place in the list is paid for. */ showAds?: boolean;
  /** Photo, name and price only. */ compact?: boolean;
};

export function ProductCard({ product, sizes, showStore = false, priority, showAds = false, compact = false }: Props) {
  const { setPreview, addToCart } = useShop();
  const [added, setAdded] = useState(false);
  const store = useCatalogue().getStore(product.storeSlug)!;
  const soldOut = isSoldOut(product);

  function add() {
    // Items with a size or colour need a choice, which the preview asks for.
    if (product.options) return setPreview(product);
    addToCart(product.slug, null);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <article className="relative">
      <Link
        href={`/product/${product.slug}`}
        className="group block"
        onClick={(event) => {
          // Opening in a new tab still goes to the item's own page.
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          setPreview(product);
        }}
      >
        <div className="aspect-square overflow-hidden rounded-md bg-mist">
          <Photo name={product.photos[0]} alt="" sizes={sizes} priority={priority} className={`zoom ${soldOut ? "opacity-45" : ""}`} />
        </div>
        <h3 className="mt-2 truncate text-[0.9375rem] leading-tight">{product.name}</h3>
        {/* As tall as the cart button that sits beside it. */}
        <p className={`flex items-center ${compact ? "h-8" : "h-10"}`}>
          <Price amount={product.price} className={compact ? "text-xl" : "text-[1.375rem]"} />
        </p>
      </Link>
      {!compact && (
        <div className="relative">
          {showStore && (
            <Link href={`/${store.slug}`} className="block truncate py-0.5 text-sm text-muted hover:text-ink hover:underline">
              {store.name}
              <span className="hidden sm:inline">, {storePlace(store)}</span>
            </Link>
          )}
          {!soldOut && (
            <button
              type="button"
              onClick={add}
              aria-label={`Add ${product.name} to cart`}
              className={`absolute bottom-full right-0 mb-0.5 grid h-9 w-12 cursor-pointer place-items-center rounded-full border after:absolute after:-inset-1 ${added ? "border-ink bg-ink text-white" : "border-ink bg-white hover:border-palm hover:bg-palm hover:text-white"}`}
            >
              <Icon name={added ? "check" : "add"} className="size-5.5" />
            </button>
          )}
        </div>
      )}
      {showAds && isSponsored(product) && (
        <span className="pointer-events-none absolute left-2 top-2 rounded-sm bg-white px-2 py-0.5 text-xs font-semibold ring-1 ring-line">
          Sponsored
        </span>
      )}
      {soldOut && (
        <span className="pointer-events-none absolute left-2 top-2 rounded-sm bg-ink px-2 py-0.5 text-xs font-semibold text-white">Sold out</span>
      )}
      <span role="status" className="sr-only">
        {added && `${product.name} added to cart`}
      </span>
    </article>
  );
}
