"use client";

import Link from "next/link";
import { useState } from "react";
import { isSponsored } from "@/lib/ads";
import { formatCedi, getStore, storePlace, type Product } from "@/lib/catalogue";
import { Icon } from "./icons";
import { Photo } from "./photo";
import { useShop } from "./shop-context";

type Props = { product: Product; sizes: string; showStore?: boolean; priority?: boolean; /** Labels the item if its place in the list is paid for. */ showAds?: boolean };

export function ProductCard({ product, sizes, showStore = false, priority, showAds = false }: Props) {
  const { setPreview, addToCart } = useShop();
  const [added, setAdded] = useState(false);
  const store = getStore(product.storeSlug)!;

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
        <div className="aspect-[4/5] overflow-hidden rounded-lg bg-mist">
          <Photo name={`${product.slug}-1`} alt="" sizes={sizes} priority={priority} className="zoom" />
        </div>
        <h3 className="mt-2 truncate font-medium">{product.name}</h3>
        <p className="text-xl font-bold leading-snug tracking-tight">{formatCedi(product.price)}</p>
      </Link>
      {showStore && (
        <Link href={`/${store.slug}`} className="block truncate py-0.5 text-sm text-muted hover:text-ink hover:underline">
          {store.name}
          <span className="hidden sm:inline">, {storePlace(store)}</span>
        </Link>
      )}
      {showAds && isSponsored(product) && (
        <span className="pointer-events-none absolute left-2 top-2 rounded-sm bg-white px-2 py-0.5 text-xs font-semibold ring-1 ring-line">Sponsored</span>
      )}
      {/* The same shape as the photo, laid over it, so the button stays in its corner at any size. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex aspect-[4/5] items-end justify-end p-2 [&>*]:pointer-events-auto">
        <button
          type="button"
          onClick={add}
          aria-label={`Add ${product.name} to cart`}
          className={`grid size-11 cursor-pointer place-items-center rounded-full ${added ? "bg-ink text-white" : "bg-white text-palm ring-1 ring-line hover:bg-palm hover:text-white"}`}
        >
          <Icon name={added ? "check" : "add"} />
        </button>
      </div>
      <span role="status" className="sr-only">
        {added && `${product.name} added to cart`}
      </span>
    </article>
  );
}
