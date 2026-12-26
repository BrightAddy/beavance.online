"use client";

import Link from "next/link";
import { storeAddress } from "@/lib/catalogue";
import { BuyBox } from "./buy-box";
import { useCatalogue } from "./catalogue-context";
import { Gallery } from "./gallery";
import { Price } from "./price";
import { Sheet } from "./sheet";
import { useShop } from "./shop-context";

export function QuickPreview() {
  const { preview: product, setPreview } = useShop();
  const { getStore } = useCatalogue();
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
            <p className="mt-2">
              <Price amount={product.price} className="text-3xl" />
            </p>
            <p className="mb-4 mt-1 text-muted">
              Sold by{" "}
              <Link href={`/${store.slug}`} onClick={close} className="inline-block py-1 font-medium text-ink underline underline-offset-4">
                {store.name}
              </Link>
              , {storeAddress(store)}
            </p>
            <BuyBox key={product.slug} product={product} place="preview" />
            <p className="mt-3 leading-relaxed">{product.description}</p>
            <Link href={`/product/${product.slug}`} onClick={close} className="mt-2 inline-block py-2 font-medium underline underline-offset-4">
              Full details
            </Link>
          </div>
        </div>
      )}
    </Sheet>
  );
}
