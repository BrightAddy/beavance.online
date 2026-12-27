"use client";

import { useCatalogue } from "@/components/catalogue-context";
import { GonePage } from "@/components/gone-page";
import { Photo } from "@/components/photo";
import { ProductGrid } from "@/components/product-grid";
import { ShareButton } from "@/components/share-button";
import { storeAddress } from "@/lib/catalogue";

/** Such as TikTok, Instagram and Facebook. */
const inWords = new Intl.ListFormat("en-GB");

export function StoreView({ slug }: { slug: string }) {
  const { getStore, getStoreProducts } = useCatalogue();
  const store = getStore(slug);
  if (!store) return <GonePage />;
  const items = getStoreProducts(store.slug);

  return (
    <main>
      <div className="grid grid-cols-3 gap-0.5 bg-white" aria-hidden="true">
        {items.slice(0, 3).map((product) => (
          <div key={product.slug} className="aspect-[4/5] bg-mist md:aspect-[2/1]">
            <Photo name={product.photos[0]} alt="" sizes="34vw" priority className="md:object-[50%_30%]" />
          </div>
        ))}
      </div>
      <div className="shell py-6 lg:flex lg:items-end lg:justify-between lg:py-12">
        <div>
          <h1 className="title">{store.name}</h1>
          <p className="mt-2 max-w-xl text-lg leading-snug">{store.about}</p>
          <p className="mt-2 text-muted">
            {storeAddress(store)}.{store.platforms.length > 0 && ` Also on ${inWords.format(store.platforms)}.`}
          </p>
        </div>
        <div className="mt-5 flex items-center gap-3 rounded-lg bg-mist p-2 pl-4 lg:mt-0">
          <span className="min-w-0 flex-1 truncate font-medium">beavance.online/{store.slug}</span>
          <ShareButton title={store.name} className="button min-h-11 px-6" />
        </div>
      </div>
      <div className="shell pb-14 lg:pb-24">
        <ProductGrid products={items} />
      </div>
    </main>
  );
}
