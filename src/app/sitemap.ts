import type { MetadataRoute } from "next";
import { sellingOpen } from "@/lib/database";
import { loadCatalogue } from "@/lib/load-catalogue";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { stores, products } = await loadCatalogue();
  // Sample stores and items are left out.
  const real = sellingOpen ? [...stores.map(({ slug }) => `/${slug}`), ...products.map(({ slug }) => `/product/${slug}`)] : [];
  return ["/", "/shop", "/stores", ...real].map((path) => ({ url: `https://beavance.online${path}` }));
}
