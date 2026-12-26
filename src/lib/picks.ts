import { getProduct, mixedProducts } from "./catalogue";

const pick = (...slugs: string[]) => slugs.map((slug) => getProduct(slug)!);

/** The items at the top of the homepage. */
export const topPicks = pick("court-sneakers", "camera-phone", "wax-print-dress");

export const bargainPrice = 200;
/** Shown beside the top picks. All of these must cost less than bargainPrice. */
export const topBargains = pick("sunglasses", "gold-hoops", "black-tee");
export const bargains = mixedProducts.filter((product) => product.price < bargainPrice).slice(0, 6);
