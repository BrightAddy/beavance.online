import type { Catalogue, Product } from "./catalogue";
import { isSoldOut } from "./catalogue";
import { sellingOpen } from "./database";

export const bargainPrice = 200;

/** The items the homepage puts first. Samples are picked by hand. Real items take turns, so every store gets a place. */
export function homePicks({ mixedProducts, getProduct }: Catalogue) {
  const byHand = (...slugs: string[]) => slugs.map((slug) => getProduct(slug)!);
  const ready = mixedProducts.filter((product) => !isSoldOut(product));
  const cheap = ready.filter((product) => product.price < bargainPrice);
  const topPicks: Product[] = sellingOpen ? ready.slice(0, 3) : byHand("court-sneakers", "camera-phone", "wax-print-dress");

  return {
    topPicks,
    /** Shown beside the top picks. */
    topBargains: sellingOpen ? cheap.filter((product) => !topPicks.includes(product)).slice(0, 3) : byHand("sunglasses", "gold-hoops", "black-tee"),
    bargains: cheap.slice(0, 6),
  };
}
