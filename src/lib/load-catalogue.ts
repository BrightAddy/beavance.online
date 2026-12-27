import { cache } from "react";
import { buildCatalogue, type Category, type DeliveryArea, type Product, type Stock, type Store } from "./catalogue";
import { readRows, sellingOpen } from "./database";
import { storePages, type PageColumns } from "./pages";
import { sampleProducts, sampleStores } from "./samples";

type ShopRow = { id: string; slug: string; name: string; category: Category; area: string | null; city: string; about: string; shop_delivery: DeliveryArea[] } & PageColumns;

export type StockRow = { option: string; position: number; quantity: number };

type ItemRow = {
  id: string;
  shop_id: string;
  slug: string;
  name: string;
  category: Category;
  price: number;
  description: string;
  photos: string[];
  option_label: string | null;
  item_stock: StockRow[];
};

/** The most rows the database gives in one answer. */
const pageSize = 1000;

async function readAll<Row>(path: string) {
  const rows: Row[] = [];
  for (;;) {
    // Pages are remade at most this often, in seconds. See revalidate in the (shop) layout.
    const page = await readRows<Row>(`${path}&limit=${pageSize}&offset=${rows.length}`, { next: { revalidate: 30 } });
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

export const stockOf = (rows: StockRow[]): Stock => Object.fromEntries(rows.map((row) => [row.option, row.quantity]));

/** Real stores and items when the database is set up, samples when it is not. */
export const loadListings = cache(async (): Promise<{ stores: Store[]; products: Product[] }> => {
  if (!sellingOpen) return { stores: sampleStores, products: sampleProducts };

  const [shops, items] = await Promise.all([
    readAll<ShopRow>("shops?select=id,slug,name,category,area,city,about,tiktok_url,instagram_url,facebook_url,shop_delivery(area,fee)&shop_delivery.order=position&order=created_at,id"),
    readAll<ItemRow>(
      "items?select=id,shop_id,slug,name,category,price,description,photos,option_label,item_stock(option,position,quantity)&order=created_at.desc,id",
    ),
  ]);
  const slugs = new Map(shops.map((shop) => [shop.id, shop.slug]));

  const products = items.flatMap((item): Product[] => {
    const storeSlug = slugs.get(item.shop_id);
    if (!storeSlug) return [];
    const rows = item.item_stock.sort((a, b) => a.position - b.position);
    return [
      {
        id: item.id,
        slug: item.slug,
        storeSlug,
        name: item.name,
        category: item.category,
        price: item.price,
        photos: item.photos,
        description: item.description,
        details: [],
        options: item.option_label ? { label: item.option_label, values: rows.map((row) => row.option) } : undefined,
        stock: stockOf(rows),
      },
    ];
  });
  const stocked = new Set(products.map((product) => product.storeSlug));
  return {
    // A store with nothing in it yet would only be an empty page to visit.
    stores: shops
      .filter((shop) => stocked.has(shop.slug))
      .map(({ slug, name, category, area, city, about, shop_delivery, ...pages }) => ({
        slug,
        name,
        category,
        area: area ?? undefined,
        city,
        platforms: storePages(pages).map(({ platform }) => platform),
        about,
        delivery: shop_delivery,
      })),
    products,
  };
});

export const loadCatalogue = cache(async () => {
  const { stores, products } = await loadListings();
  return buildCatalogue(stores, products);
});
