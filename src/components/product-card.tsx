"use client";

import Link from "next/link";
import { useState } from "react";
import { formatCedi, getStore, type Product } from "@/lib/catalogue";
import { Photo } from "./photo";
import { useShop } from "./shop-context";

type Props = { product: Product; sizes: string; showStore?: boolean };

export function ProductCard({ product, sizes, showStore = false }: Props) {
  const { setPreview, addToCart } = useShop();
  const [added, setAdded] = useState(false);

  function add() {
    // Items with a size or colour need a choice, which the preview asks for.
    if (product.options) return setPreview(product);
    addToCart(product.slug, null);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <article>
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
        <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-mist">
          <Photo name={`${product.slug}-1`} alt="" sizes={sizes} className="zoom" />
          <span className="absolute bottom-2 left-2 rounded-full bg-ink/80 px-2.5 py-1 text-xs font-medium text-white">
            {product.photos} photos
          </span>
        </div>
        <h3 className="mt-2.5 truncate text-[1.0625rem] font-medium">{product.name}</h3>
        <p className="text-xl font-bold tracking-tight">{formatCedi(product.price)}</p>
        {showStore && <p className="truncate text-sm text-muted">{getStore(product.storeSlug)?.name}</p>}
      </Link>
      <button
        type="button"
        onClick={add}
        aria-label={`Add ${product.name} to cart`}
        className="mt-2.5 h-11 w-full cursor-pointer rounded-full border border-palm font-semibold text-palm hover:bg-palm hover:text-white"
      >
        <span aria-live="polite">{added ? "Added" : "Add to cart"}</span>
      </button>
    </article>
  );
}
