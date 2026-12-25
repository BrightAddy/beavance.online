import type { Product } from "@/lib/catalogue";
import { ProductCard } from "./product-card";

/** Items in one line to swipe through. */
export function ProductRow({ products }: { products: Product[] }) {
  return (
    <ul className="shell mt-4 flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] sm:scroll-px-6 sm:gap-4 lg:mt-6 lg:scroll-px-10">
      {products.map((product) => (
        <li key={product.slug} className="w-[42vw] max-w-52 shrink-0 snap-start">
          <ProductCard product={product} showStore sizes="(min-width: 500px) 208px, 42vw" />
        </li>
      ))}
    </ul>
  );
}
