"use client";

import Link from "next/link";
import { useCatalogue } from "@/components/catalogue-context";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/photo";
import { Price } from "@/components/price";
import { ProductGrid } from "@/components/product-grid";
import { QuantitySelect } from "@/components/quantity-select";
import { useShop } from "@/components/shop-context";
import { UnpaidOrder } from "@/components/unpaid-order";
import { cartItems, cartTotal, chosenItems, lineKey, lineStock, type CartItem } from "@/lib/cart";
import { formatCedi, storeAddress } from "@/lib/catalogue";

const tick = "size-5.5 shrink-0 cursor-pointer accent-palm";

export function CartView({ checkoutOpen }: { checkoutOpen: boolean }) {
  const catalogue = useCatalogue();
  const { mixedProducts, stores } = catalogue;
  const { cart, cartReady, setQuantity, setLater } = useShop();

  const items = cartItems(cart, catalogue);
  const buyable = items.filter((item) => lineStock(item) > 0);
  const chosen = chosenItems(items);
  const chosenCount = chosen.reduce((sum, { line }) => sum + line.quantity, 0);
  const storeCount = new Set(chosen.map(({ product }) => product.storeSlug)).size;
  const more = mixedProducts.filter((product) => !items.some((item) => item.product === product)).slice(0, 10);

  const choose = (some: CartItem[], on: boolean) => setLater(some.map(({ line }) => line), !on);

  return (
    <main className="shell min-h-[70svh] pb-14 pt-4 lg:pb-20 lg:pt-6">
      <h1 className="heading">Cart</h1>
      {checkoutOpen && <UnpaidOrder />}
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
              <input
                type="checkbox"
                className={tick}
                disabled={buyable.length === 0}
                checked={buyable.length > 0 && chosen.length === buyable.length}
                onChange={(event) => choose(buyable, event.target.checked)}
              />
              Select all ({buyable.length})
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
                            disabled={lineStock(item) === 0}
                            checked={chosen.includes(item)}
                            onChange={(event) => choose([item], event.target.checked)}
                          />
                          <Link
                            href={`/product/${product.slug}`}
                            className="size-26 shrink-0 overflow-hidden rounded-md bg-mist lg:size-34"
                            tabIndex={-1}
                            aria-hidden="true"
                          >
                            <Photo name={product.photos[0]} alt="" sizes="136px" />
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
                              {lineStock(item) > 0 ? (
                                <QuantitySelect
                                  value={line.quantity}
                                  limit={lineStock(item)}
                                  onChange={(quantity) => setQuantity(line, quantity)}
                                  label={`How many ${product.name}`}
                                  className="w-20"
                                />
                              ) : (
                                <span className="rounded-sm bg-ink px-2 py-1 text-sm font-semibold text-white">Sold out</span>
                              )}
                            </div>
                            {lineStock(item) > 0 && lineStock(item) < line.quantity && (
                              <p className="mt-1 text-sm font-medium text-alert">Only {lineStock(item)} left</p>
                            )}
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
            {checkoutOpen && chosen.length > 0 ? (
              <>
                <p className="text-sm text-muted">Delivery is added at checkout.</p>
                <Link href="/checkout" className="button mt-3 h-12 w-full lg:h-14 lg:text-lg">
                  Checkout ({chosenCount})
                </Link>
              </>
            ) : (
              <button type="button" disabled className="mt-3 h-12 w-full rounded-full bg-mist font-semibold text-muted lg:h-14 lg:text-lg">
                {checkoutOpen ? "Choose what to buy" : "Checkout opens soon"}
              </button>
            )}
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
