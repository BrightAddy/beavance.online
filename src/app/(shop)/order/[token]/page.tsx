import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { checkoutOpen } from "@/lib/server/orders";
import { OrderView } from "@/views/order";

// The link is private, so it must not be passed on to other sites either.
export const metadata: Metadata = { title: "Your order", robots: { index: false }, referrer: "no-referrer" };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  if (!checkoutOpen) notFound();
  return <OrderView token={(await params).token} />;
}
