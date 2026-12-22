import { BuyBox } from "@/components/buy-box";
import { Gallery } from "@/components/gallery";
import { ProductGrid } from "@/components/product-grid";
import { ShareButton } from "@/components/share-button";
import { StoreCard } from "@/components/store-card";
import { formatCedi, getStore, getStoreProducts, mixedProducts, type Product } from "@/lib/catalogue";

export function ProductView({ product }: { product: Product }) {
  const store = getStore(product.storeSlug)!;
  const similar = mixedProducts.filter((other) => other.storeSlug !== store.slug).slice(0, 12);
  const others = getStoreProducts(store.slug).filter((other) => other !== product);

  return (
    <main>
      <div className="mx-auto max-w-7xl md:grid md:grid-cols-2 md:gap-10 md:p-6 lg:gap-16 lg:p-10">
        <Gallery product={product} sizes="(min-width: 768px) 50vw, 100vw" priority />
        <div className="px-4 pt-5 md:px-0 lg:pt-6">
          <h1 className="title">{product.name}</h1>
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
            className="my-5 h-12 cursor-pointer rounded-full border border-ink px-7 font-semibold hover:bg-ink hover:text-white"
          />
          <StoreCard store={store} />
        </div>
      </div>
      <section className="shell pt-12 lg:pt-16">
        <h2 className="heading mb-4">More from {store.name}</h2>
        <ProductGrid products={others} />
      </section>
      <section className="shell py-12 lg:py-16">
        <h2 className="heading mb-4">From other stores</h2>
        <ProductGrid products={similar} showStore />
      </section>
    </main>
  );
}
