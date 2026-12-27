import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { checkoutOpen } from "@/lib/server/orders";
import { CheckoutView } from "@/views/checkout";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function Page() {
  if (!checkoutOpen) notFound();
  return <CheckoutView />;
}
