import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatCedi } from "@/lib/catalogue";
import { sellingOpen } from "@/lib/database";
import { loadCatalogue } from "@/lib/load-catalogue";
import { shareUrl } from "@/lib/photos";
import { ProductView } from "@/views/product";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const { products } = await loadCatalogue();
  return products.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { getProduct } = await loadCatalogue();
  const product = getProduct((await params).slug);
  if (!product) return {};
  const title = `${product.name}, ${formatCedi(product.price)}`;
  return {
    title,
    description: product.description,
    alternates: { canonical: `/product/${product.slug}` },
    // Sample items should not turn up in search results.
    robots: { index: sellingOpen },
    openGraph: {
      title,
      description: product.description,
      images: [{ url: shareUrl(product.photos[0]) }],
    },
  };
}

export default async function Page({ params }: Props) {
  const { getProduct } = await loadCatalogue();
  const product = getProduct((await params).slug);
  if (!product) notFound();
  return <ProductView slug={product.slug} />;
}
