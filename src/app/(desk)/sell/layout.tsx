import { SellerGate } from "@/components/desk/seller-context";

/** Keeps the seller's store and items loaded while they move between these pages. */
export default function SellLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SellerGate>{children}</SellerGate>;
}
