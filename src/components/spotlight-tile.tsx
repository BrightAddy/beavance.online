"use client";

import Link from "next/link";
import { formatCedi, type Product } from "@/lib/catalogue";
import { Photo } from "./photo";
import { useShop } from "./shop-context";

/** An item at the top of the homepage: the photo fills the tile, with its price on a plate. */
export function SpotlightTile({ product, large = false }: { product: Product; large?: boolean }) {
  const { setPreview } = useShop();

  return (
    <Link
      href={`/product/${product.slug}`}
      className="group relative block size-full overflow-hidden rounded-lg bg-mist"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        setPreview(product);
      }}
    >
      <Photo
        name={`${product.slug}-1`}
        alt=""
        sizes={large ? "(min-width: 1024px) 29vw, (min-width: 640px) 50vw, 100vw" : "(min-width: 1024px) 15vw, (min-width: 640px) 25vw, 50vw"}
        priority
        className="zoom absolute inset-0"
      />
      <span className={`absolute bottom-2 left-2 max-w-[calc(100%-1rem)] rounded-md bg-white ${large ? "px-3.5 py-2.5" : "px-2.5 py-1.5"}`}>
        <span className={`block truncate font-medium leading-tight ${large ? "text-lg" : "text-sm"}`}>{product.name}</span>
        <span className={`block font-bold leading-tight tracking-tight ${large ? "text-2xl" : "text-lg"}`}>{formatCedi(product.price)}</span>
      </span>
    </Link>
  );
}
