import Link from "next/link";
import { getStoreProducts, storeAddress, type Store } from "@/lib/catalogue";
import { Photo } from "./photo";
import { ProductCard } from "./product-card";

/** One store shown large on the homepage, with its items beside it. */
export function StoreFeature({ store }: { store: Store }) {
  const items = getStoreProducts(store.slug);

  return (
    <section aria-labelledby="feature-title" className="mt-12 bg-mist lg:mt-20 lg:grid lg:grid-cols-[5fr_7fr]">
      <div className="aspect-[5/4] lg:aspect-auto lg:min-h-[36rem]">
        <div className="relative size-full">
          <Photo name={`${items[0].slug}-1`} alt="" sizes="(min-width: 1024px) 42vw, 100vw" className="absolute inset-0 object-[50%_12%]" />
        </div>
      </div>
      <div className="flex min-w-0 flex-col justify-center py-8 lg:py-14">
        <div className="px-4 sm:px-6 lg:px-10">
          <h2 id="feature-title" className="title">
            {store.name}
          </h2>
          <p className="mt-3 max-w-md text-lg leading-snug">{store.about}</p>
          <p className="mt-1 text-muted">
            {storeAddress(store)}. Goes live on {store.platform}.
          </p>
          <Link href={`/${store.slug}`} className="button mt-5">
            Visit the store
          </Link>
        </div>
        <ul className="mt-7 flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto px-4 [scrollbar-width:none] sm:scroll-px-6 sm:gap-4 sm:px-6 lg:grid lg:grid-cols-4 lg:px-10">
          {items.slice(1, 5).map((product) => (
            <li key={product.slug} className="w-[42vw] max-w-52 shrink-0 snap-start lg:w-auto">
              <ProductCard product={product} sizes="(min-width: 1024px) 13vw, 42vw" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
