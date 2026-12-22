import Link from "next/link";
import { BuyBox } from "@/components/buy-box";
import { Gallery } from "@/components/gallery";
import { ProductGrid } from "@/components/product-grid";
import { ShareButton } from "@/components/share-button";
import { formatCedi, getStore, getStoreProducts, type Product } from "@/lib/catalogue";

export function ProductView({ product }: { product: Product }) {
  const store = getStore(product.storeSlug)!;
  const others = getStoreProducts(store.slug).filter((other) => other !== product);

  return (
    <main>
      <div className="mx-auto max-w-7xl md:grid md:grid-cols-2 md:gap-10 md:p-6 lg:gap-16 lg:p-10">
        <Gallery product={product} sizes="(min-width: 768px) 50vw, 100vw" priority />
        <div className="px-4 pt-5 md:px-0 lg:pt-6">
          <Link href={`/${store.slug}`} className="inline-block py-1 font-medium underline underline-offset-4">
            {store.name}
          </Link>
          <h1 className="title mt-1">{product.name}</h1>
          <p className="mb-6 mt-3 text-3xl font-bold tracking-tight">{formatCedi(product.price)}</p>
          <BuyBox product={product} />
          <p className="mt-8 max-w-prose text-lg leading-relaxed">{product.description}</p>
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {product.details.map((detail) => (
              <li key={detail} className="py-3">
                {detail}
              </li>
            ))}
          </ul>
          <ShareButton
            title={product.name}
            className="mt-5 h-12 cursor-pointer rounded-full border border-ink px-7 font-semibold hover:bg-ink hover:text-white"
          />
        </div>
      </div>
      <section className="shell py-14 lg:py-20">
        <h2 className="title mb-6">More from {store.name}</h2>
        <ProductGrid products={others} />
      </section>
    </main>
  );
}
