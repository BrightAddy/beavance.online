import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStore, getStoreProducts, stores } from "@/lib/catalogue";
import { shareUrl } from "@/lib/photos";
import { StoreView } from "@/views/store";

type Props = { params: Promise<{ store: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return stores.map(({ slug }) => ({ store: slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const store = getStore((await params).store);
  if (!store) return {};
  const image = { url: shareUrl(getStoreProducts(store.slug)[0].slug), width: 960, height: 1200 };
  return {
    title: store.name,
    description: store.about,
    alternates: { canonical: `/${store.slug}` },
    // Sample stores should not turn up in search results.
    robots: { index: false },
    openGraph: { title: store.name, description: store.about, images: [image] },
  };
}

export default async function Page({ params }: Props) {
  const store = getStore((await params).store);
  if (!store) notFound();
  return <StoreView store={store} />;
}
