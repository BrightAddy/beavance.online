export const categories = ["Phones & tech", "Shoes", "Fashion", "Bags", "Beauty", "Accessories", "Household"] as const;

export type Category = (typeof categories)[number];

export const platforms = ["TikTok", "Instagram", "Facebook"] as const;

export type Platform = (typeof platforms)[number];

export type Store = {
  /** The store's own link: beavance.online/<slug>. */
  slug: string;
  name: string;
  category: Category;
  /** The market or neighbourhood shoppers know, such as Circle in Accra. */
  area?: string;
  city: string;
  /** Where else the seller sells. Empty if nowhere. */
  platforms: Platform[];
  about: string;
  /** Where the store delivers and for how much, in its own order. Empty until the seller sets it. */
  delivery?: DeliveryArea[];
};

export type DeliveryArea = { area: string; fee: number };

export type Product = {
  slug: string;
  storeSlug: string;
  name: string;
  category: Category;
  /** Price in Ghana cedi. */
  price: number;
  /** Photo names, as lib/photos.ts reads them. The first is the main one. */
  photos: string[];
  description: string;
  details: string[];
  options?: { label: string; values: string[] };
  /** Real items only: how many are left of each choice. Items without choices use an empty key. */
  stock?: Stock;
  /** The item's row in the database. Samples have none. */
  id?: string;
};

export type Stock = Record<string, number>;

/** The photo that stands for each category. */
export const categoryPhotos: Record<Category, string> = {
  "Phones & tech": "wireless-headphones-1",
  Shoes: "green-trainers-1",
  Fashion: "blue-print-dress-2",
  Bags: "leather-satchel-1",
  Beauty: "body-oil-1",
  Accessories: "sunglasses-1",
  Household: "market-basket-1",
};

/** The area if there is one, else the town. This is what shoppers filter by. */
export function storePlace(store: Store) {
  return store.area ?? store.city;
}

export function storeAddress(store: Pick<Store, "area" | "city">) {
  return store.area ? `${store.area}, ${store.city}` : store.city;
}

export type Catalogue = ReturnType<typeof buildCatalogue>;

export function buildCatalogue(stores: Store[], products: Product[]) {
  const storeBySlug = new Map(stores.map((store) => [store.slug, store]));
  const productBySlug = new Map(products.map((product) => [product.slug, product]));
  const shelves = new Map(stores.map((store) => [store.slug, [] as Product[]]));
  for (const product of products) shelves.get(product.storeSlug)?.push(product);
  const longest = Math.max(0, ...[...shelves.values()].map((shelf) => shelf.length));

  return {
    stores,
    products,
    places: [...new Set(stores.map(storePlace))].sort(),
    /** Every item, taking one from each store in turn so no single store fills the page. */
    mixedProducts: Array.from({ length: longest }, (_, turn) =>
      [...shelves.values()].flatMap((shelf) => shelf.slice(turn, turn + 1)),
    ).flat(),
    getStore: (slug: string) => storeBySlug.get(slug),
    getProduct: (slug: string) => productBySlug.get(slug),
    getStoreProducts: (slug: string) => shelves.get(slug) ?? [],
  };
}

export function isSoldOut(product: Product) {
  return product.stock !== undefined && Object.values(product.stock).every((quantity) => quantity === 0);
}

/** True when every word typed begins a word in the texts. "Sneakers" also finds "sneaker". */
export function matchesQuery(query: string, ...texts: string[]) {
  const text = ` ${texts.join(" ").toLowerCase()}`;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return words.every((word) => text.includes(` ${word.length > 3 ? word.replace(/s$/, "") : word}`));
}

/** Whole cedi stay short. Anything with pesewas shows both digits. */
export function formatAmount(amount: number) {
  return amount.toLocaleString("en-GH", { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 });
}

export function formatCedi(amount: number) {
  return `GH₵${formatAmount(amount)}`;
}
