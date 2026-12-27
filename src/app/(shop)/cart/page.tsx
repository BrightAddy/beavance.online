import type { Metadata } from "next";
import { checkoutOpen } from "@/lib/server/orders";
import { CartView } from "@/views/cart";

export const metadata: Metadata = { title: "Cart", alternates: { canonical: "/cart" }, robots: { index: false } };

export default function Page() {
  return <CartView checkoutOpen={checkoutOpen} />;
}
