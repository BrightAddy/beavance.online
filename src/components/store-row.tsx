import Link from "next/link";
import { getStoreProducts, type Store } from "@/lib/catalogue";
import { Photo } from "./photo";
import { ProductCard } from "./product-card";

/** One store on the homepage, with its items to swipe through. */
export function StoreRow({ store }: { store: Store }) {
  const items = getStoreProducts(store.slug);

  return (
    <section aria-labelledby={`store-${store.slug}`} className="pt-10 lg:pt-16">
      <div className="shell flex items-center gap-3">
        <span className="size-14 shrink-0 overflow-hidden rounded-full bg-mist" aria-hidden="true">
          <Photo name={`${items[0].slug}-1`} alt="" sizes="56px" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`store-${store.slug}`} className="truncate text-2xl font-semibold tracking-tight lg:text-3xl">
            {store.name}
          </h2>
          <p className="truncate text-muted">
            {store.category} in {store.city}
          </p>
        </div>
        <Link
          href={`/${store.slug}`}
          aria-label={`Visit ${store.name}`}
          className="flex h-11 shrink-0 items-center rounded-full bg-ink px-5 font-semibold text-white hover:bg-palm"
        >
          Visit
        </Link>
      </div>
      <ul className="shell mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto pb-1 [scrollbar-width:none] sm:scroll-px-6 sm:gap-5 lg:mt-6 lg:grid lg:grid-cols-4">
        {items.map((product) => (
          <li key={product.slug} className="w-[66vw] max-w-72 shrink-0 snap-start lg:w-auto lg:max-w-none">
            <ProductCard product={product} sizes="(min-width: 1024px) 24vw, 66vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}
