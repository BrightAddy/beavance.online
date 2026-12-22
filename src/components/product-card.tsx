import Link from "next/link";
import { formatCedi, type Product } from "@/lib/products";
import { Photo } from "./photo";

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="aspect-[4/5] overflow-hidden rounded-md bg-mist">
        <Photo
          name={product.slug}
          alt=""
          sizes="(min-width: 1024px) 24vw, (min-width: 768px) 32vw, 48vw"
          className="zoom"
        />
      </div>
      <div className="mt-3 sm:flex sm:justify-between sm:gap-4">
        <h3 className="font-medium leading-snug group-hover:underline">{product.name}</h3>
        <p className="mt-0.5 font-semibold sm:mt-0">{formatCedi(product.price)}</p>
      </div>
      <p className="mt-0.5 text-sm text-muted">{product.vendor}</p>
    </Link>
  );
}
