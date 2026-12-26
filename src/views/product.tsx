"use client";

import Link from "next/link";
import { BuyBox } from "@/components/buy-box";
import { useCatalogue } from "@/components/catalogue-context";
import { CategoryLink } from "@/components/category-link";
import { CloseItem } from "@/components/close-item";
import { Gallery } from "@/components/gallery";
import { GonePage } from "@/components/gone-page";
import { ProductGrid } from "@/components/product-grid";
import { Icon } from "@/components/icons";
import { Price } from "@/components/price";
import { ShareButton } from "@/components/share-button";
import { storeAddress } from "@/lib/catalogue";

export function ProductView({ slug }: { slug: string }) {
  const { getProduct, getStore, getStoreProducts, mixedProducts } = useCatalogue();
  const product = getProduct(slug);
  // It sold or was taken down while the shopper had the page open.
  if (!product) return <GonePage />;
  const store = getStore(product.storeSlug)!;
  const others = getStoreProducts(store.slug).filter((other) => other !== product);
  const elsewhere = mixedProducts.filter((other) => other.storeSlug !== store.slug);
  // The same kind of item first, then a mix.
  const similar = [
    ...elsewhere.filter((other) => other.category === product.category),
    ...elsewhere.filter((other) => other.category !== product.category),
  ].slice(0, 20);

  return (
    <main>
      {/* The cross stays in reach while the page scrolls: under the search on phones, under the header on computers. */}
      <div className="shell sticky top-[4.250rem] z-20 h-0 lg:top-21">
        <CloseItem className="absolute right-3 top-3 md:right-6 md:top-1 lg:right-10" />
      </div>
      <nav aria-label="Where you are" className="shell flex min-h-13 items-center gap-1.5 text-sm text-muted max-md:hidden">
        <Link href="/" className="py-3 hover:text-ink hover:underline">
          Home
        </Link>
        <Icon name="right" className="size-3.5" />
        <CategoryLink category={product.category} className="py-3 hover:text-ink hover:underline">
          {product.category}
        </CategoryLink>
        <Icon name="right" className="size-3.5" />
        <span className="truncate text-ink">{product.name}</span>
      </nav>
      <div className="mx-auto max-w-[90rem] md:grid md:grid-cols-2 md:gap-8 md:px-6 lg:gap-10 lg:px-10">
        <Gallery product={product} sizes="(min-width: 768px) 46vw, 100vw" priority page />
        <div className="px-4 pt-4 md:px-0 md:pt-0">
          <h1 className="text-2xl font-semibold leading-tight tracking-tight lg:text-3xl">{product.name}</h1>
          <p className="mt-1 text-muted">
            Sold by{" "}
            <Link href={`/${store.slug}`} className="inline-block py-1 font-medium text-ink underline underline-offset-4">
              {store.name}
            </Link>
            , {storeAddress(store)}
          </p>
          <p className="mb-5 mt-3">
            <Price amount={product.price} className="text-4xl" />
          </p>
          <BuyBox product={product} place="page" />
          <p className="mt-5 max-w-prose whitespace-pre-line text-lg leading-relaxed">{product.description}</p>
          {product.details.length > 0 && (
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {product.details.map((detail) => (
                <li key={detail} className="py-2.5">
                  {detail}
                </li>
              ))}
            </ul>
          )}
          <ShareButton
            title={product.name}
            className="mt-5 h-12 cursor-pointer rounded-full border border-ink px-7 font-semibold hover:bg-ink hover:text-white"
          />
        </div>
      </div>
      {others.length > 0 && (
        <section className="shell pt-10 lg:pt-14">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="heading">More from {store.name}</h2>
            <Link href={`/${store.slug}`} className="shrink-0 py-2 font-medium underline underline-offset-4">
              Visit store
            </Link>
          </div>
          <ProductGrid products={others} />
        </section>
      )}
      <section className="shell py-10 lg:py-14">
        <h2 className="heading mb-4">You may also like</h2>
        <ProductGrid products={similar} showStore />
      </section>
    </main>
  );
}
