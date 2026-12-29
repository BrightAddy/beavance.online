import type { Metadata } from "next";
import { SellerOrders } from "@/components/desk/seller-orders";

export const metadata: Metadata = { title: "Orders" };

export default function Page() {
  return <SellerOrders />;
}
