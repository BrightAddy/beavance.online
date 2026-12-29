import type { Metadata } from "next";
import { RiderPage } from "@/components/desk/rider-page";

// The link is private, so it must not be passed on to other sites either.
export const metadata: Metadata = { title: "Delivery", robots: { index: false }, referrer: "no-referrer" };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return <RiderPage token={(await params).token} />;
}
