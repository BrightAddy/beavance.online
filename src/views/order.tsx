"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useCatalogue } from "@/components/catalogue-context";
import { ErrorLine } from "@/components/desk/fields";
import { Loading, LoadFailed } from "@/components/desk/states";
import { Photo } from "@/components/photo";
import { Price } from "@/components/price";
import { useShop } from "@/components/shop-context";
import { StoreDelivery } from "@/components/store-delivery";
import { TestNotice } from "@/components/test-notice";
import { formatCedi } from "@/lib/catalogue";
import { rememberUnpaidOrder, saveOrder, unpaidOrder, type OrderAnswer } from "@/lib/order";

/** How often to ask whether the money has arrived, in milliseconds. */
const interval = 5_000;
/** How often to look for news of the delivery. */
const deliveryInterval = 15_000;

export function OrderView({ token }: { token: string }) {
  const router = useRouter();
  const { products } = useCatalogue();
  const { cartReady, removeLines } = useShop();
  const [answer, setAnswer] = useState<OrderAnswer | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/order?token=${encodeURIComponent(token)}`, { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setAnswer(body);
      saveOrder(token);
      setError("");
    } catch (problem) {
      setError(problem instanceof Error && /not found/.test(problem.message) ? problem.message : "This did not load. Check your connection.");
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const order = answer?.order;
  const status = order?.status;
  const waiting = status === "held";
  const coming = status === "paid" && order?.shops.some(({ stage }) => stage === "packing" || stage === "sent");

  // Mobile money can take a minute to go through, so keep looking while the items are held.
  useEffect(() => {
    if (!waiting && !coming) return;
    const timer = setInterval(() => !document.hidden && load(), waiting ? interval : deliveryInterval);
    return () => clearInterval(timer);
  }, [waiting, coming, load]);

  useEffect(() => {
    if (!order || !cartReady || order.status === "held" || unpaidOrder() !== token) return;
    rememberUnpaidOrder(null);
    if (order.status === "paid") {
      const slugs = new Map(products.map((product) => [product.id, product.slug]));
      removeLines(
        order.shops.flatMap(({ items }) =>
          items.flatMap((item) => {
            const slug = item.id && slugs.get(item.id);
            return slug ? [{ slug, option: item.option || null }] : [];
          }),
        ),
      );
    }
    // Stock has changed since the shop's pages were made.
    router.refresh();
  }, [order, cartReady, products, removeLines, router, token]);

  async function cancel() {
    setBusy(true);
    try {
      const response = await fetch(`/api/order?token=${encodeURIComponent(token)}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      rememberUnpaidOrder(null);
      router.push("/cart");
      router.refresh();
    } catch {
      setError("That did not work. Check your connection and try again.");
      setBusy(false);
    }
  }

  if (!order || !answer) {
    return <main className="min-h-[70svh]">{error ? <LoadFailed message={error} onRetry={load} /> : <Loading />}</main>;
  }

  const minutes = Math.ceil(order.seconds_left / 60);
  const [title, text] = {
    held:
      answer.payment === "failed"
        ? ["The payment did not go through", "You have not been charged. Go back to checkout to try again."]
        : answer.payment === "trying"
          ? ["Waiting for your payment", "Approve it on your phone. This page changes by itself when the money arrives."]
          : ["Your order is not paid yet", minutes > 0 ? `We are keeping your items for ${minutes} more minute${minutes === 1 ? "" : "s"}.` : "Your items are about to go back on sale."],
    paid: coming
      ? ["Thank you, your order is paid", "Follow it here. You can come back any time under Orders."]
      : ["Your order", "Nothing more is on its way."],
    expired: [
      order.cancelled ? "This order was cancelled" : "This order ran out of time",
      "The items are back on sale. If you did pay, open this page again in a few minutes.",
    ],
    refund_due: ["We are sending your money back", "Your payment came in after your items went back on sale, so you get all of it back."],
    refunded: ["Your money is on its way back", "Your payment came in after your items went back on sale. Refunds take 3 to 10 working days."],
  }[order.status];

  return (
    <main className="mx-auto min-h-[70svh] max-w-2xl px-4 py-6 sm:px-6 md:py-10">
      <div role="status">
        <h1 className="heading">{title}</h1>
        <p className="mt-2 text-lg text-muted">{text}</p>
      </div>
      {order.test && <TestNotice />}
      <ErrorLine>{error}</ErrorLine>

      {order.status === "held" && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {answer.payment === "failed" ? (
            <Link href="/checkout" className="button h-13 px-8">
              Back to checkout
            </Link>
          ) : (
            order.pay_url && (
              <a href={order.pay_url} className="button h-13 px-8">
                Pay {formatCedi(order.total)}
              </a>
            )
          )}
          <button
            type="button"
            disabled={busy}
            onClick={cancel}
            className="h-13 cursor-pointer rounded-full border border-line px-6 font-semibold hover:border-ink disabled:opacity-60"
          >
            Cancel order
          </button>
        </div>
      )}
      {!waiting && order.status !== "expired" && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link href="/shop" className="button h-13 px-8">
            Continue shopping
          </Link>
          <Link href="/orders" className="flex h-13 items-center rounded-full border border-line px-6 font-semibold hover:border-ink">
            See my orders
          </Link>
        </div>
      )}
      {order.status === "expired" && (
        <Link href="/cart" className="button mt-5 h-13 px-8">
          Back to cart
        </Link>
      )}

      {order.shops.map((shop) => (
        <section key={shop.id} className="mt-6 border-t border-line pt-5">
          <h2 className="text-xl font-semibold">{shop.name}</h2>
          {order.status === "paid" && <StoreDelivery token={token} shop={shop} onChanged={load} />}
          <ul className="mt-3 space-y-3">
            {shop.items.map((item) => (
              <li key={`${item.id}${item.name}${item.option}`} className="flex items-center gap-3">
                <span className="size-16 shrink-0 overflow-hidden rounded-md bg-mist">
                  <Photo name={item.photo} alt="" sizes="64px" />
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate">{item.name}</span>
                  <span className="mt-1 block text-sm text-muted">
                    {item.option && `${item.option}, `}
                    {item.quantity} × {formatCedi(item.price)}
                  </span>
                </span>
                <Price amount={item.price * item.quantity} className="text-lg" />
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between">
            <span>Delivery to {shop.area}</span>
            <span>{shop.delivery_fee === 0 ? "Free" : formatCedi(shop.delivery_fee)}</span>
          </p>
        </section>
      ))}
      <p className="mt-6 flex items-center justify-between border-t border-line pt-4 text-lg font-semibold">
        Total
        <Price amount={order.total} className="text-2xl" />
      </p>
      <dl className="mt-6 grid gap-x-6 gap-y-2 border-t border-line pt-5 sm:grid-cols-[auto_1fr]">
        <dt className="text-muted">Order number</dt>
        <dd className="font-medium">{order.reference}</dd>
        <dt className="text-muted">Deliver to</dt>
        <dd className="font-medium">
          {order.name}, {order.address}
        </dd>
      </dl>
    </main>
  );
}
