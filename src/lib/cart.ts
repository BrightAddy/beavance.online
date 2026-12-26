import type { Catalogue, Product } from "./catalogue";

export type CartLine = { slug: string; option: string | null; quantity: number };

export type CartItem = { line: CartLine; product: Product };

/** Tells apart the same item in two sizes. */
export const lineKey = (line: CartLine) => `${line.slug}/${line.option ?? ""}`;

export function cartItems(lines: CartLine[], { getProduct }: Catalogue): CartItem[] {
  return lines.flatMap((line) => {
    const product = getProduct(line.slug);
    return product ? [{ line, product }] : [];
  });
}

export function cartTotal(items: CartItem[]) {
  return items.reduce((sum, { line, product }) => sum + product.price * line.quantity, 0);
}

/** How many of a cart line can still be bought. Samples never run out. */
export function lineStock({ line, product }: CartItem) {
  return product.stock ? (product.stock[line.option ?? ""] ?? 0) : Infinity;
}
