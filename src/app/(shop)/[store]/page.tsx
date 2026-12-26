import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sellingOpen } from "@/lib/database";
import { loadCatalogue } from "@/lib/load-catalogue";
import { shareUrl } from "@/lib/photos";
import { StoreView } from "@/views/store";

type Props = { params: Promise<{ store: string }> };

export async function generateStaticParams() {
  const { stores } = await loadCatalogue();
  return stores.map(({ slug }) => ({ store: slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { getStore, getStoreProducts } = await loadCatalogue();
  const store = getStore((await params).store);
  if (!store) return {};
  const image = { url: shareUrl(getStoreProducts(store.slug)[0].photos[0]) };
  return {
    title: store.name,
    description: store.about || `${store.name} on Beavance`,
    alternates: { canonical: `/${store.slug}` },
    // Sample stores should not turn up in search results.
    robots: { index: sellingOpen },
    openGraph: { title: store.name, description: store.about, images: [image] },
  };
}

export default async function Page({ params }: Props) {
  const { getStore } = await loadCatalogue();
  const store = getStore((await params).store);
  if (!store) notFound();
  return <StoreView slug={store.slug} />;
}
