import Link from "next/link";
import type { Product } from "@/lib/catalogue";
import { Icon, type IconName } from "./icons";
import { ProductCard } from "./product-card";

type Props = { title: string; icon: IconName; tone: string; href: string; more: string; products: Product[] };

/** Three items under a loud heading. Two of these sit side by side at the top of the homepage. */
export function DealRow({ title, icon, tone, href, more, products }: Props) {
  return (
    <section>
      <Link href={href} className="group flex min-h-11 items-center justify-between gap-3">
        <h2 className={`flex items-center gap-1.5 text-[1.375rem] font-extrabold uppercase leading-none tracking-[-0.02em] lg:text-[1.625rem] ${tone}`}>
          <Icon name={icon} className="size-6 shrink-0 lg:size-7" />
          {title}
        </h2>
        <span className="flex shrink-0 items-center gap-1 text-sm font-medium group-hover:underline lg:text-base">
          {more}
          <Icon name="right" className="size-4" />
        </span>
      </Link>
      <ul className="mt-1.5 grid grid-cols-3 gap-2.5 sm:gap-3">
        {products.map((product) => (
          <li key={product.slug} className="min-w-0">
            <ProductCard product={product} compact priority sizes="(min-width: 1024px) 16vw, 32vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}
