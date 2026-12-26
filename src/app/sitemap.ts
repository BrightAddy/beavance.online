import type { MetadataRoute } from "next";

export const dynamic = "force-static";

// Sample stores and items are left out until real vendors join.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: "https://beavance.online/" }, { url: "https://beavance.online/shop" }, { url: "https://beavance.online/stores" }];
}
