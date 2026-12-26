import type { Product } from "./catalogue";

export type Ad = {
  storeSlug: string;
  headline: string;
  /** The item the ad shows. Its price appears on the banner. */
  productSlug: string;
  /** Which of the item's photos to use. */
  photo: number;
  /** Matches the photo's own background, so the photo melts into the banner. Must suit dark text. */
  color: string;
};

// Sample ads, shown until vendors can book their own.
export const topAds: Ad[] = [
  { storeSlug: "circle-gadgets", headline: "Hear every beat", productSlug: "studio-headphones", photo: 1, color: "#f09a35" },
  { storeSlug: "bolga-weave", headline: "Set a brighter table", productSlug: "stoneware-bowls", photo: 1, color: "#edd8e2" },
];

export const wideAd: Ad = {
  storeSlug: "sneaker-spot",
  headline: "Red, black and hard to miss",
  productSlug: "high-tops",
  photo: 2,
  color: "#d2d14a",
};

const sponsoredSlugs = ["smart-watch", "suede-shoes", "eau-de-parfum"];
/** Where sponsored items go in a list: near the start, then once more per screen or two. */
const sponsoredSlots = [1, 8, 15];

export function isSponsored(product: Product) {
  return sponsoredSlugs.includes(product.slug);
}

/** Moves sponsored items up a list. It never adds one, so search results stay relevant. */
export function withSponsored(products: Product[]): Product[] {
  const list = products.filter((product) => !isSponsored(product));
  products.filter(isSponsored).forEach((product, index) => list.splice(sponsoredSlots[index] ?? list.length, 0, product));
  return list;
}
