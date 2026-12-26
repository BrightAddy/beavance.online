import type { Metadata } from "next";
import { Dashboard } from "@/components/desk/dashboard";

export const metadata: Metadata = {
  title: "Sell on Beavance",
  description: "Open a free store on Beavance and sell what you show on your lives.",
  alternates: { canonical: "/sell" },
  robots: { index: true },
};

export default function Page() {
  return <Dashboard />;
}
