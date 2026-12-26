"use client";

import Link from "next/link";
import type { Ad } from "@/lib/ads";
import { formatCedi } from "@/lib/catalogue";
import { useCatalogue } from "./catalogue-context";
import { Photo } from "./photo";

/** A vendor's paid banner. Always carries the word "Ad". */
export function AdBanner({ ad, wide = false }: { ad: Ad; wide?: boolean }) {
  const { getStore, getProduct } = useCatalogue();
  const store = getStore(ad.storeSlug)!;
  const product = getProduct(ad.productSlug)!;

  return (
    <Link
      href={`/${store.slug}`}
      style={{ backgroundColor: ad.color }}
      className={`group relative isolate flex h-full overflow-hidden rounded-lg text-ink ${wide ? "min-h-56 lg:min-h-80" : "min-h-52 lg:min-h-60"}`}
    >
      <span
        className={`absolute inset-y-0 right-0 -z-10 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_35%)] ${wide ? "w-[58%] lg:w-[44%]" : "w-[60%]"}`}
      >
        <Photo
          name={product.photos[ad.photo - 1]}
          alt=""
          sizes={wide ? "(min-width: 1024px) 44vw, 58vw" : "(min-width: 1024px) 24vw, 52vw"}
          className="zoom"
        />
      </span>
      <span className={`flex flex-col items-start justify-between p-4 lg:p-6 ${wide ? "w-[56%] lg:p-10" : "w-[58%]"}`}>
        <span>
          <span className="block text-sm font-medium">{store.name}</span>
          <span
            className={`mt-1 block text-balance font-display font-bold leading-[0.98] tracking-[-0.04em] ${wide ? "text-3xl lg:text-6xl" : "text-[1.75rem] lg:text-3xl"}`}
          >
            {ad.headline}
          </span>
        </span>
        <span className="mt-4 block">
          <span className="block text-sm leading-tight">{product.name}</span>
          <span className={`block font-bold tracking-tight ${wide ? "text-2xl lg:text-3xl" : "text-xl"}`}>{formatCedi(product.price)}</span>
        </span>
      </span>
      <span className="absolute right-2 top-2 rounded-sm bg-white px-2 py-0.5 text-xs font-semibold">Ad</span>
    </Link>
  );
}
