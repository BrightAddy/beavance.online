import type { Product } from "@/lib/catalogue";
import { ProductCard } from "./product-card";

/** Six items in one line, to swipe through on a phone. */
export function ProductRow({ products, priority }: { products: Product[]; priority?: boolean }) {
  return (
    <ul className="shell mt-3 flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] sm:scroll-px-6 sm:gap-3 lg:mt-4 lg:grid lg:grid-cols-6">
      {products.map((product) => (
        <li key={product.slug} className="w-[38vw] max-w-48 shrink-0 snap-start lg:w-auto lg:max-w-none">
          <ProductCard product={product} showStore priority={priority} sizes="(min-width: 1024px) 16vw, (min-width: 500px) 192px, 38vw" />
        </li>
      ))}
    </ul>
  );
}
