import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/buy-box";
import { CategoryLink } from "@/components/category-link";
import { Photo } from "@/components/photo";
import { ProductCard } from "@/components/product-card";
import { shareUrl } from "@/lib/photos";
import { formatCedi, getProduct, products } from "@/lib/products";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return products.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProduct((await params).slug);
  if (!product) return {};
  const title = `${product.name}, ${formatCedi(product.price)}`;
  return {
    title,
    description: product.description,
    alternates: { canonical: `/product/${product.slug}` },
    // Sample items should not turn up in search results.
    robots: { index: false },
    openGraph: { title, description: product.description, images: [{ url: shareUrl(product.slug), width: 960, height: 1200 }] },
  };
}

export default async function ProductPage({ params }: Props) {
  const product = getProduct((await params).slug);
  if (!product) notFound();

  const related = [
    ...products.filter((other) => other !== product && other.category === product.category),
    ...products.filter((other) => other !== product && other.category !== product.category),
  ].slice(0, 4);

  return (
    <main>
      <div className="lg:grid lg:grid-cols-[1.250fr_1fr]">
        <div className="aspect-[4/5] overflow-hidden bg-mist lg:sticky lg:top-[4.250rem] lg:aspect-auto lg:h-[calc(100svh-4.250rem)]">
          <Photo name={product.slug} alt={product.name} sizes="(min-width: 1024px) 56vw, 100vw" priority className="lg:object-[50%_20%]" />
        </div>
        <div className="px-4 py-8 sm:px-6 lg:px-14 lg:py-16 xl:px-20">
          <nav aria-label="Breadcrumb" className="text-muted">
            <CategoryLink category="All" className="py-2 hover:text-ink">
              Shop
            </CategoryLink>
            <span aria-hidden="true"> / </span>
            <CategoryLink category={product.category} className="py-2 hover:text-ink">
              {product.category}
            </CategoryLink>
          </nav>
          <h1 className="title mt-4">{product.name}</h1>
          <p className="mt-4 text-2xl font-semibold">{formatCedi(product.price)}</p>
          <BuyBox product={product} />
          <p className="mt-10 max-w-prose text-lg leading-relaxed">{product.description}</p>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {product.details.map((detail) => (
              <li key={detail} className="py-3.5">
                {detail}
              </li>
            ))}
          </ul>
          <p className="mt-8 font-semibold">{product.vendor}</p>
          <p className="text-muted">
            Sells from {product.city}. Shown live on {product.shownOn}.
          </p>
        </div>
      </div>

      <section className="shell py-14 lg:py-24">
        <h2 className="title">You may also like</h2>
        <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 lg:grid-cols-4">
          {related.map((other) => (
            <li key={other.slug}>
              <ProductCard product={other} />
            </li>
          ))}
        </ul>
        <Link href="/#shop" className="button mt-12">
          See everything
        </Link>
      </section>
    </main>
  );
}
