"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/photo";
import { Price } from "@/components/price";
import { ProductGrid } from "@/components/product-grid";
import { QuantitySelect } from "@/components/quantity-select";
import { useShop } from "@/components/shop-context";
import { cartItems, cartTotal, lineKey, type CartItem } from "@/lib/cart";
import { formatCedi, mixedProducts, storeAddress, stores } from "@/lib/catalogue";

const tick = "size-5.5 shrink-0 cursor-pointer accent-palm";

export function CartView() {
  const { cart, cartReady, setQuantity } = useShop();
  /** Items the shopper is leaving for later. Everything else is being bought. */
  const [skipped, setSkipped] = useState<string[]>([]);

  const items = cartItems(cart);
  const chosen = items.filter(({ line }) => !skipped.includes(lineKey(line)));
  const chosenCount = chosen.reduce((sum, { line }) => sum + line.quantity, 0);
  const storeCount = new Set(chosen.map(({ product }) => product.storeSlug)).size;
  const more = mixedProducts.filter((product) => !items.some((item) => item.product === product)).slice(0, 10);

  function choose(some: CartItem[], on: boolean) {
    const keys = some.map(({ line }) => lineKey(line));
    setSkipped((current) => [...current.filter((key) => !keys.includes(key)), ...(on ? [] : keys)]);
  }

  return (
    <main className="shell min-h-[70svh] pb-14 pt-4 lg:pb-20 lg:pt-6">
      <h1 className="heading">Cart</h1>
      {!cartReady ? null : items.length === 0 ? (
        <div className="mt-4 rounded-lg bg-mist px-6 py-16 text-center">
          <p className="font-display text-2xl font-semibold">Your cart is empty</p>
          <Link href="/" className="button mt-6">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="mt-3 lg:grid lg:grid-cols-[1fr_22rem] lg:items-start lg:gap-14">
          <div>
            <label className="flex h-12 w-fit cursor-pointer items-center gap-3 font-medium">
              <input type="checkbox" className={tick} checked={chosen.length === items.length} onChange={(event) => choose(items, event.target.checked)} />
              Select all ({items.length})
            </label>
            {stores.map((store) => {
              const fromStore = items.filter(({ product }) => product.storeSlug === store.slug);
              if (fromStore.length === 0) return null;
              return (
                <section key={store.slug} className="border-t border-line pt-3">
                  <h2 className="flex items-center gap-2 font-semibold">
                    <Icon name="stores" className="size-5" />
                    <Link href={`/${store.slug}`} className="py-1.5 hover:underline">
                      {store.name}
                    </Link>
                    <span className="truncate text-sm font-normal text-muted">{storeAddress(store)}</span>
                  </h2>
                  <ul>
                    {fromStore.map((item) => {
                      const { line, product } = item;
                      return (
                        <li key={lineKey(line)} className="flex items-center gap-3 py-3 lg:gap-4">
                          <input
                            type="checkbox"
                            className={tick}
                            aria-label={`Buy ${product.name} now`}
                            checked={chosen.includes(item)}
                            onChange={(event) => choose([item], event.target.checked)}
                          />
                          <Link href={`/product/${product.slug}`} className="size-26 shrink-0 overflow-hidden rounded-md bg-mist lg:size-34" tabIndex={-1} aria-hidden="true">
                            <Photo name={`${product.slug}-1`} alt="" sizes="136px" />
                          </Link>
                          <div className="min-w-0 flex-1 self-stretch">
                            <div className="flex items-start justify-between gap-2">
                              <Link href={`/product/${product.slug}`} className="min-w-0 pt-1 leading-tight hover:underline">
                                {product.name}
                              </Link>
                              <button
                                type="button"
                                onClick={() => setQuantity(line, 0)}
                                aria-label={`Remove ${product.name}`}
                                className="-mr-2 -mt-1.5 grid size-11 shrink-0 cursor-pointer place-items-center rounded-md text-muted hover:bg-mist hover:text-ink"
                              >
                                <Icon name="trash" className="size-5.5" />
                              </button>
                            </div>
                            {line.option && (
                              <p className="-mt-1 text-sm text-muted">
                                {product.options?.label} {line.option}
                              </p>
                            )}
                            <div className="mt-1.5 flex items-center justify-between gap-2">
                              <Price amount={product.price} className="text-[1.375rem]" />
                              <QuantitySelect value={line.quantity} onChange={(quantity) => setQuantity(line, quantity)} label={`How many ${product.name}`} className="w-20" />
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
          {/* Above the bottom bar on phones, beside the items on computers. */}
          <section
            aria-label="Order summary"
            className="sticky bottom-[calc(3.750rem+env(safe-area-inset-bottom))] z-10 -mx-4 border-t border-line bg-white px-4 py-3 sm:-mx-6 sm:px-6 lg:top-24 lg:mx-0 lg:rounded-lg lg:border lg:p-6"
          >
            <h2 className="hidden text-xl font-semibold lg:block">Order summary</h2>
            <p className="hidden justify-between border-b border-line py-4 lg:flex">
              <span>Items ({chosenCount})</span>
              <span>{formatCedi(cartTotal(chosen))}</span>
            </p>
            <p className="flex items-center justify-between text-lg font-semibold lg:pt-4" aria-live="polite">
              Total
              <Price amount={cartTotal(chosen)} className="text-2xl" />
            </p>
            {storeCount > 1 && <p className="text-sm text-muted">One payment covers all {storeCount} stores.</p>}
            <button type="button" disabled className="mt-3 h-12 w-full rounded-full bg-mist font-semibold text-muted lg:h-14 lg:text-lg">
              Checkout opens soon
            </button>
          </section>
        </div>
      )}
      <section className="pt-10 lg:pt-14">
        <h2 className="heading mb-4">You may also like</h2>
        <ProductGrid products={more} showStore />
      </section>
    </main>
  );
}
