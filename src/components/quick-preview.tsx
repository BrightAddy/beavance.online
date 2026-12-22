"use client";

import Link from "next/link";
import { formatCedi, getStore } from "@/lib/catalogue";
import { BuyBox } from "./buy-box";
import { Gallery } from "./gallery";
import { Sheet } from "./sheet";
import { useShop } from "./shop-context";

export function QuickPreview() {
  const { preview: product, setPreview } = useShop();
  const close = () => setPreview(null);
  const store = product && getStore(product.storeSlug);

  return (
    <Sheet open={product !== null} onClose={close} label={product?.name ?? "Preview"} side="preview">
      {product && store && (
        <div className="overflow-y-auto overscroll-contain max-md:px-4 max-md:pb-6 md:grid md:grid-cols-2 md:gap-8 md:p-6">
          <div className="max-md:-mx-4 max-md:mb-4">
            <Gallery product={product} sizes="(min-width: 768px) 440px, 100vw" />
          </div>
          {/* No box of its own on phones, so the buy button can stay in view while the photos scroll. */}
          <div className="max-md:contents md:flex md:flex-col md:justify-center md:pr-6">
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">{product.name}</h2>
            <p className="mb-4 mt-1 text-2xl font-bold tracking-tight">{formatCedi(product.price)}</p>
            <BuyBox key={product.slug} product={product} stickyOnPhone />
            <p className="mt-3 leading-relaxed">{product.description}</p>
            <div className="mt-4 flex flex-wrap gap-x-6 font-medium underline underline-offset-4">
              <Link href={`/product/${product.slug}`} onClick={close} className="py-2">
                Full details
              </Link>
              <Link href={`/${store.slug}`} onClick={close} className="py-2">
                Visit {store.name}
              </Link>
            </div>
          </div>
        </div>
      )}
    </Sheet>
  );
}
