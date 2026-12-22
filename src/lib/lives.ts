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
  { photo: "live-dress", alt: "Vendor showing clothes from a rail", vendor: "Ama's Closet", platform: "TikTok", productSlug: "wax-print-dress" },
  { photo: "live-shoes", alt: "Sneakers held up to the camera", vendor: "Kofi Kicks", platform: "TikTok", productSlug: "white-sneakers" },
  { photo: "live-beauty", alt: "Vendor applying cream to skin", vendor: "Tamale Naturals", platform: "Facebook", productSlug: "shea-butter" },
  { photo: "live-bags", alt: "Leather bag carried on the shoulder", vendor: "Osu Leather", platform: "Instagram", productSlug: "leather-tote" },
];
