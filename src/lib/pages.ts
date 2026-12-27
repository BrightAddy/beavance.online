import { platforms, type Platform } from "./catalogue";

/** A store's pages as the database keeps them. Null where the seller has none. */
export type PageColumns = { tiktok_url: string | null; instagram_url: string | null; facebook_url: string | null };

const columns = { TikTok: "tiktok_url", Instagram: "instagram_url", Facebook: "facebook_url" } as const satisfies Record<Platform, keyof PageColumns>;

/** The pages a store has, in the order to show them. */
export function storePages(shop: PageColumns) {
  return platforms.flatMap((platform) => {
    const url = shop[columns[platform]];
    return url ? [{ platform, url }] : [];
  });
}
