import type { Metadata } from "next";
import { ShopView } from "@/views/shop";

export const metadata: Metadata = {
  title: "Shop everything",
  description: "Search every item from every store on Beavance, with prices in Ghana cedi.",
  alternates: { canonical: "/shop" },
};

export default function Page() {
  return <ShopView />;
}
