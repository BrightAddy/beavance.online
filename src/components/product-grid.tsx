import type { Product } from "@/lib/catalogue";
import { ProductCard } from "./product-card";

type Props = { products: Product[]; showStore?: boolean; /** Loads the first photos straight away. */ first?: boolean; showAds?: boolean };

export function ProductGrid({ products, showStore, first, showAds }: Props) {
  return (
    <ul className="grid grid-cols-2 gap-x-2.5 gap-y-5 sm:grid-cols-3 sm:gap-x-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-y-7">
      {products.map((product, index) => (
        <li key={product.slug} className="min-w-0">
          <ProductCard
            product={product}
            showStore={showStore}
            showAds={showAds}
            priority={first && index < 4}
            sizes="(min-width: 1024px) 19vw, (min-width: 768px) 24vw, (min-width: 640px) 32vw, 48vw"
          />
        </li>
      ))}
    </ul>
  );
}
