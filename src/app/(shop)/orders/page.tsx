import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sellingOpen } from "@/lib/database";
import { OrdersView } from "@/views/orders";

export const metadata: Metadata = { title: "My orders", robots: { index: false } };

export default function Page() {
  if (!sellingOpen) notFound();
  return <OrdersView />;
}
