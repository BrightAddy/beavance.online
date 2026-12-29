import type { Metadata } from "next";
import { UsualRate } from "@/components/desk/delivery-form";

export const metadata: Metadata = { title: "Delivery prices" };

export default function Page() {
  return <UsualRate />;
}
