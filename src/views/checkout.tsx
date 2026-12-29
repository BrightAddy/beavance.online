"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useCatalogue } from "@/components/catalogue-context";
import { ErrorLine, Field, input } from "@/components/desk/fields";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/photo";
import { PlacePicker } from "@/components/place-picker";
import { Price } from "@/components/price";
import { useShop } from "@/components/shop-context";
import { TestNotice } from "@/components/test-notice";
import { UnpaidOrder } from "@/components/unpaid-order";
import { cartItems, cartTotal, chosenItems, lineKey } from "@/lib/cart";
import { formatCedi } from "@/lib/catalogue";
import { runPublic } from "@/lib/database";
import { rememberUnpaidOrder, saveOrder, unpaidOrder } from "@/lib/order";
import { ghanaPhone } from "@/lib/phone";
import { savedPlace, savePlace, type Place } from "@/lib/place";

const price = (amount: number) => (amount === 0 ? "Free" : formatCedi(amount));

export function CheckoutView() {
  const router = useRouter();
  const catalogue = useCatalogue();
  const { cart, cartReady } = useShop();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [place, setPlace] = useState<Place | null>(null);
  /** What each store asks to deliver there. A store that has not said where it sends from is missing. */
  const [fees, setFees] = useState<Record<string, number> | null>(null);
  /** Goes up to ask for the fees again. */
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const chosen = chosenItems(cartItems(cart, catalogue));
  const parts = catalogue.stores.flatMap((store) => {
    const items = chosen.filter(({ product }) => product.storeSlug === store.slug);
    if (items.length === 0) return [];
    return [{ store, items, fee: fees?.[store.slug] }];
  });
  const closed = fees !== null && parts.some(({ fee }) => fee === undefined);
  const itemsTotal = cartTotal(chosen);
  const deliveryTotal = parts.reduce((sum, { fee }) => sum + (fee ?? 0), 0);
  // Adding decimals can leave a stray fraction of a pesewa.
  const total = Math.round((itemsTotal + deliveryTotal) * 100) / 100;
  const ready = fees !== null && !closed;
  const slugs = parts.map(({ store }) => store.slug).join(" ");

  useEffect(() => setPlace(savedPlace()), []);

  useEffect(() => {
    setFees(null);
    if (!place || !slugs) return;
    let current = true;
    runPublic<Record<string, number>>("delivery_fees", { to_place: place.id, shop_slugs: slugs.split(" ") }).then(
      (answer) => current && setFees(answer),
      () => current && setError("The delivery fee did not load. Check your connection, then pick your area again."),
    );
    return () => {
      current = false;
    };
  }, [place, slugs, round]);

  async function pay() {
    if (!place || !ready) return setError("Wait for the delivery fee, or pick your area again.");
    if (!ghanaPhone(phone)) return setError("Check your phone number. It must be a Ghana number.");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          address,
          lines: chosen.map(({ line, product }) => ({ item: product.id, option: line.option ?? "", quantity: line.quantity })),
          place: place.id,
          expected: total,
          replaces: unpaidOrder(),
        }),
      });
      const answer = await response.json();
      if (response.ok) {
        rememberUnpaidOrder(answer.token);
        saveOrder(answer.token);
        savePlace(place);
        window.location.assign(answer.url);
        return;
      }
      setError(answer.error);
      // Prices, fees or stock are not what this page shows.
      if (response.status === 409) {
        router.refresh();
        setRound(round + 1);
      }
    } catch {
      setError("That did not work. Check your connection and try again.");
    }
    setBusy(false);
  }

  if (!cartReady) return <main className="min-h-[70svh]" />;
  if (chosen.length === 0) {
    return (
      <main className="shell min-h-[70svh] py-6">
        <h1 className="heading">Checkout</h1>
        <UnpaidOrder />
        <div className="mt-4 rounded-lg bg-mist px-6 py-16 text-center">
          <p className="font-display text-2xl font-semibold">Nothing to buy yet</p>
          <Link href="/cart" className="button mt-6">
            Go to cart
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="shell min-h-[70svh] pb-14 pt-4 lg:pb-20 lg:pt-6">
      <h1 className="heading">Checkout</h1>
      <TestNotice />
      <UnpaidOrder />
      <form
        className="mt-5 lg:grid lg:grid-cols-[1fr_22rem] lg:items-start lg:gap-14"
        onSubmit={(event) => {
          event.preventDefault();
          pay();
        }}
      >
        <div className="space-y-9">
          <section aria-labelledby="contact" className="space-y-5">
            <h2 id="contact" className="text-xl font-semibold">
              Your details
            </h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Full name">
                {(props) => (
                  <input {...props} required minLength={2} maxLength={60} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className={input} />
                )}
              </Field>
              <Field label="Phone number">
                {(props) => (
                  <input
                    {...props}
                    required
                    type="tel"
                    autoComplete="tel"
                    placeholder="024 123 4567"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    className={input}
                  />
                )}
              </Field>
            </div>
            <Field label="Your area or town" help="Type it, then pick it from the list. This sets your delivery fee.">
              {(props) => (
                <PlacePicker
                  {...props}
                  value={place}
                  onChange={(picked) => {
                    setPlace(picked);
                    setError("");
                  }}
                />
              )}
            </Field>
            <Field label="Address and landmark" help="So the rider can find you.">
              {(props) => (
                <textarea
                  {...props}
                  required
                  minLength={5}
                  maxLength={200}
                  rows={2}
                  autoComplete="street-address"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  className={`${input} h-auto py-3`}
                />
              )}
            </Field>
            <Field label="Email (optional)" help="Paystack sends your payment receipt here.">
              {(props) => (
                <input {...props} type="email" maxLength={120} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={input} />
              )}
            </Field>
          </section>

          {parts.map(({ store, items, fee }) => (
            <section key={store.slug} aria-label={store.name} className="border-t border-line pt-5">
              <h2 className="flex items-center gap-2 text-xl font-semibold">
                <Icon name="stores" className="size-5.5" />
                {store.name}
              </h2>
              <ul className="mt-3 space-y-3">
                {items.map(({ line, product }) => (
                  <li key={lineKey(line)} className="flex items-center gap-3">
                    <span className="size-16 shrink-0 overflow-hidden rounded-md bg-mist">
                      <Photo name={product.photos[0]} alt="" sizes="64px" />
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate">{product.name}</span>
                      <span className="mt-1 block text-sm text-muted">
                        {line.option && `${product.options?.label} ${line.option}, `}
                        {line.quantity} × {formatCedi(product.price)}
                      </span>
                    </span>
                    <Price amount={product.price * line.quantity} className="text-lg" />
                  </li>
                ))}
              </ul>
              {fees && (
                <p className={`mt-4 rounded-md bg-mist p-3 ${fee === undefined ? "font-medium" : "flex justify-between gap-3"}`}>
                  {fee === undefined ? (
                    "This store has not said where it sends from yet, so you cannot buy from it today."
                  ) : (
                    <>
                      <span>
                        Delivery to {place?.label}
                        {items.length > 1 && <span className="block text-sm text-muted">One fee for all {items.length} items</span>}
                      </span>
                      <span className="font-semibold">{price(fee)}</span>
                    </>
                  )}
                </p>
              )}
            </section>
          ))}
        </div>

        <section aria-label="Order summary" className="mt-8 border-t border-line pt-5 lg:sticky lg:top-24 lg:mt-0 lg:rounded-lg lg:border lg:p-6">
          <h2 className="text-xl font-semibold">Order summary</h2>
          <dl className="mt-3 space-y-2">
            <div className="flex justify-between">
              <dt>Items</dt>
              <dd>{formatCedi(itemsTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Delivery</dt>
              <dd>{ready ? price(deliveryTotal) : place && !closed ? "Working it out" : "Pick your area"}</dd>
            </div>
            <div className="flex items-center justify-between border-t border-line pt-3 text-lg font-semibold">
              <dt>Total</dt>
              <dd aria-live="polite">
                <Price amount={total} className="text-2xl" />
              </dd>
            </div>
          </dl>
          <div className="mt-3">
            <ErrorLine>{error}</ErrorLine>
          </div>
          {closed ? (
            <Link href="/cart" className="button mt-3 h-14 w-full text-lg">
              Change your cart
            </Link>
          ) : (
            <button type="submit" disabled={busy} className="button mt-3 h-14 w-full text-lg disabled:opacity-60">
              {busy ? "Opening payment" : ready ? `Pay ${formatCedi(total)}` : "Pay"}
            </button>
          )}
          <p className="mt-3 text-sm text-muted">Pay with mobile money or card, through Paystack. We keep your items for 10 minutes while you pay.</p>
        </section>
      </form>
    </main>
  );
}
