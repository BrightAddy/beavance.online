import type { Metadata } from "next";
import { PayoutDesk } from "@/components/desk/payout-desk";

export const metadata: Metadata = { title: "Pay sellers" };

export default function Page() {
  return <PayoutDesk />;
}
