"use client";

import { formatCedi } from "@/lib/catalogue";
import type { Live } from "@/lib/lives";
import { useCatalogue } from "./catalogue-context";
import { Photo } from "./photo";
import { useShop } from "./shop-context";

export function LiveCard({ live }: { live: Live }) {
  const { setPreview } = useShop();
  const { getProduct, getStore } = useCatalogue();
  const product = getProduct(live.productSlug)!;
  const store = getStore(product.storeSlug)!;

  return (
    <button
      type="button"
      onClick={() => setPreview(product)}
      className="group relative isolate flex aspect-[9/15] w-full cursor-pointer flex-col justify-between overflow-hidden rounded-lg bg-mist p-3 text-left text-ink"
    >
      <Photo
        name={live.photo}
        alt={live.alt}
        sizes="(min-width: 1024px) 24vw, 68vw"
        className="zoom absolute inset-0 -z-10"
      />
      <span className="self-start rounded-full bg-ink/80 px-3 py-1.5 text-sm font-medium text-white">
        {store.name} on {store.platforms[0]}
      </span>
      <span className="flex w-full items-center gap-3 rounded-md bg-white p-2">
        <span className="size-14 shrink-0 overflow-hidden rounded-sm bg-mist">
          <Photo name={product.photos[0]} alt="" sizes="56px" />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium">{product.name}</span>
          <span className="block text-lg font-bold leading-tight">{formatCedi(product.price)}</span>
        </span>
      </span>
    </button>
  );
}
