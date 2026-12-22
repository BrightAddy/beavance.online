import type { Product } from "@/lib/catalogue";
import { ProductCard } from "./product-card";

export function ProductGrid({ products, showStore }: { products: Product[]; showStore?: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-x-2.5 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-y-12">
      {products.map((product) => (
        <li key={product.slug} className="min-w-0">
          <ProductCard product={product} showStore={showStore} sizes="(min-width: 1024px) 24vw, (min-width: 768px) 32vw, 48vw" />
        </li>
      ))}
    </ul>
  );
}
