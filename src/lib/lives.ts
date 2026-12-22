import type { Platform } from "./products";

export type Live = {
  /** Photo name in public/photos. */
  photo: string;
  alt: string;
  vendor: string;
  platform: Platform;
  /** The item pinned to this live. */
  productSlug: string;
};

// Sample lives, shown until vendors connect their own.
export const lives: Live[] = [
  { photo: "live-dress", alt: "Vendor leaning on a rail of linen clothes", vendor: "Ama's Closet", platform: "TikTok", productSlug: "linen-dress" },
  { photo: "live-beauty", alt: "Cream being rubbed into the back of a hand", vendor: "Tamale Naturals", platform: "Facebook", productSlug: "shea-butter" },
  { photo: "live-bags", alt: "Brown leather satchel worn over a green coat", vendor: "Osu Leather", platform: "Instagram", productSlug: "leather-satchel" },
  { photo: "live-sandals", alt: "Rows of leather sandals laid out for sale", vendor: "Kofi Kicks", platform: "TikTok", productSlug: "leather-sandals" },
];
