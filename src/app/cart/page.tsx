import type { Metadata } from "next";
import { CartView } from "@/views/cart";

export const metadata: Metadata = { title: "Cart", alternates: { canonical: "/cart" }, robots: { index: false } };

export default function Page() {
  return <CartView />;
}
