import { getProduct, mixedProducts } from "./catalogue";

/** The six items at the top of the homepage. */
export const topPicks = ["court-sneakers", "camera-phone", "wax-print-dress", "leather-satchel", "wireless-headphones", "print-shirt"].map(
  (slug) => getProduct(slug)!,
);

export const bargainPrice = 200;
export const bargains = mixedProducts.filter((product) => product.price < bargainPrice).slice(0, 6);
