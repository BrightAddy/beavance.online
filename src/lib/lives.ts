export type Live = {
  /** Photo name in public/photos. */
  photo: string;
  alt: string;
  /** The item pinned to this live. Its store is the one that is live. */
  productSlug: string;
};

// Sample lives, shown until vendors connect their own.
export const lives: Live[] = [
  { photo: "live-dress", alt: "Vendor leaning on a rail of linen clothes", productSlug: "linen-dress" },
  { photo: "live-beauty", alt: "Cream being rubbed into the back of a hand", productSlug: "shea-butter" },
  { photo: "live-bags", alt: "Brown leather satchel worn over a green coat", productSlug: "leather-satchel" },
  { photo: "live-sandals", alt: "Rows of leather sandals laid out for sale", productSlug: "leather-sandals" },
];
