"use client";

import Link from "next/link";
import { formatCedi, getProduct, storeAddress, stores } from "@/lib/catalogue";
import { Photo } from "./photo";
import { Sheet } from "./sheet";
import { useShop } from "./shop-context";

const step = "grid size-11 cursor-pointer place-items-center text-xl font-medium";

export function Cart() {
  const { cart, cartOpen, setCartOpen, setQuantity } = useShop();
  const items = cart.map((line) => ({ line, product: getProduct(line.slug)! }));
  const storeCount = new Set(items.map(({ product }) => product.storeSlug)).size;
  const total = items.reduce((sum, { line, product }) => sum + product.price * line.quantity, 0);

  return (
    <Sheet open={cartOpen} onClose={() => setCartOpen(false)} label="Your cart" side="right">
      <h2 className="border-b border-line px-5 py-5 text-2xl font-semibold tracking-tight">Your cart</h2>
      {items.length === 0 ? (
        <div className="grid flex-1 place-content-center justify-items-center gap-5 p-8 text-center">
          <p className="text-lg">Your cart is empty.</p>
          <button type="button" className="button" onClick={() => setCartOpen(false)}>
            Keep shopping
          </button>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5">
            {stores.map((store) => {
              const fromStore = items.filter(({ product }) => product.storeSlug === store.slug);
              if (fromStore.length === 0) return null;
              return (
                <section key={store.slug} className="border-b border-line py-5 last:border-0">
                  <h3 className="text-lg font-semibold leading-tight">
                    <Link href={`/${store.slug}`} onClick={() => setCartOpen(false)} className="hover:underline">
                      {store.name}
                    </Link>
                  </h3>
                  <p className="text-sm text-muted">Sent from {storeAddress(store)}</p>
                  <ul>
                    {fromStore.map(({ line, product }) => (
                      <li key={`${line.slug}-${line.option}`} className="mt-4 flex gap-4">
                        <div className="h-28 w-[5.625rem] shrink-0 overflow-hidden rounded-md bg-mist">
                          <Photo name={`${product.slug}-1`} alt="" sizes="90px" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium leading-snug">{product.name}</p>
                          {line.option && (
                            <p className="text-sm text-muted">
                              {product.options?.label} {line.option}
                            </p>
                          )}
                          <p className="font-bold">{formatCedi(product.price)}</p>
                          <div className="mt-1 flex items-center justify-between">
                            <div className="flex items-center rounded-full border border-line">
                              <button type="button" className={step} aria-label={`One less ${product.name}`} onClick={() => setQuantity(line, line.quantity - 1)}>
                                −
                              </button>
                              <span className="min-w-6 text-center font-medium" aria-live="polite">
                                {line.quantity}
                              </span>
                              <button type="button" className={step} aria-label={`One more ${product.name}`} onClick={() => setQuantity(line, line.quantity + 1)}>
                                +
                              </button>
                            </div>
                            <button type="button" className="h-11 cursor-pointer px-2 text-sm underline underline-offset-4" onClick={() => setQuantity(line, 0)} aria-label={`Remove ${product.name}`}>
                              Remove
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
          <div className="border-t border-line p-5 pb-[max(1.250rem,env(safe-area-inset-bottom))]">
            <p className="flex justify-between text-xl font-bold">
              <span>Total</span>
              <span>{formatCedi(total)}</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              {storeCount > 1
                ? `One payment, ${storeCount} deliveries. Each store sends its own items. Delivery fees are extra.`
                : "Delivery fee is extra."}
            </p>
            <button type="button" disabled className="mt-4 h-14 w-full rounded-full bg-mist text-lg font-semibold text-muted">
              Checkout opens soon
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}
