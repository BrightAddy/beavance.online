"use client";

import Link from "next/link";
import { useState } from "react";
import { formatCedi, getStore, storePlace, type Product } from "@/lib/catalogue";
import { Icon } from "./icons";
import { Photo } from "./photo";
import { useShop } from "./shop-context";

type Props = { product: Product; sizes: string; showStore?: boolean; priority?: boolean };

export function ProductCard({ product, sizes, showStore = false, priority }: Props) {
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
        <Link href={`/${store.slug}`} className="block truncate py-1 pr-12 text-sm text-muted hover:text-ink hover:underline">
          {store.name}
          <span className="hidden sm:inline">, {storePlace(store)}</span>
        </Link>
      )}
      <button
        type="button"
        onClick={add}
        aria-label={`Add ${product.name} to cart`}
        className={`absolute bottom-0 right-0 grid size-11 cursor-pointer place-items-center rounded-full text-white ${added ? "bg-ink" : "bg-palm hover:bg-palm-deep"}`}
      >
        <Icon name={added ? "check" : "add"} />
      </button>
      <span role="status" className="sr-only">
        {added && `${product.name} added to cart`}
      </span>
    </article>
  );
}
