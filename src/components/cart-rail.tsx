"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cartItems, cartTotal, lineKey, lineStock } from "@/lib/cart";
import { useCatalogue } from "./catalogue-context";
import { Icon } from "./icons";
import { Photo } from "./photo";
import { Price } from "./price";
import { QuantitySelect } from "./quantity-select";
import { useShop } from "./shop-context";

/** On computers, the cart stays open down the side once something is in it. globals.css makes room for it. */
export function CartRail() {
  const { cart, cartCount, setQuantity } = useShop();
  const pathname = usePathname();
  const items = cartItems(cart, useCatalogue());
  if (items.length === 0 || ["/cart", "/checkout"].includes(pathname) || pathname.startsWith("/order/")) return null;

  return (
    <aside aria-label="Your cart" className="cart-rail fixed inset-y-0 right-0 z-30 hidden w-52 flex-col border-l border-line bg-white">
      <div className="border-b border-line p-4 text-center">
        <p className="flex items-center justify-center gap-2 rounded-md bg-mist py-2 font-medium">
          <Icon name="cart" className="size-5" />
          Subtotal
        </p>
        <p className="py-3.5" aria-live="polite">
          <Price amount={cartTotal(items.filter((item) => lineStock(item) > 0))} className="text-2xl" />
        </p>
        <Link href="/cart" className="button w-full px-4">
          Go to cart ({cartCount})
        </Link>
      </div>
      <ul className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
        {items.map(({ line, product }) => {
          const left = lineStock({ line, product });
          return (
            <li key={lineKey(line)} className="border-b border-line py-4 text-center last:border-0">
              <Link href={`/product/${product.slug}`} className="block">
                <span className="mx-auto block size-32 overflow-hidden rounded-md bg-mist">
                  <Photo name={product.photos[0]} alt="" sizes="128px" />
                </span>
                <span className="mt-2 block truncate text-sm">{product.name}</span>
                {line.option && (
                  <span className="block text-sm text-muted">
                    {product.options?.label} {line.option}
                  </span>
                )}
              </Link>
              <Price amount={product.price} className="my-2 inline-block text-lg" />
              <div className="flex justify-center gap-1">
                {left > 0 ? (
                  <QuantitySelect
                    value={line.quantity}
                    limit={left}
                    onChange={(quantity) => setQuantity(line, quantity)}
                    label={`How many ${product.name}`}
                    className="w-20"
                  />
                ) : (
                  <span className="self-center text-sm font-semibold">Sold out</span>
                )}
                <button
                  type="button"
                  onClick={() => setQuantity(line, 0)}
                  aria-label={`Remove ${product.name}`}
                  className="grid size-11 cursor-pointer place-items-center rounded-md text-muted hover:bg-mist hover:text-ink"
                >
                  <Icon name="trash" className="size-5" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
