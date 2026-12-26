import { getProduct, type Product } from "./catalogue";

export type CartLine = { slug: string; option: string | null; quantity: number };

export type CartItem = { line: CartLine; product: Product };

/** Tells apart the same item in two sizes. */
export const lineKey = (line: CartLine) => `${line.slug}/${line.option ?? ""}`;

export function cartItems(lines: CartLine[]): CartItem[] {
  return lines.map((line) => ({ line, product: getProduct(line.slug)! }));
}

export function cartTotal(items: CartItem[]) {
  return items.reduce((sum, { line, product }) => sum + product.price * line.quantity, 0);
}
