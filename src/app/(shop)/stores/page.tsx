import type { Metadata } from "next";
import { StoresView } from "@/views/stores";

export const metadata: Metadata = {
  title: "Stores",
  description: "Find a Beavance store by its name or area.",
  alternates: { canonical: "/stores" },
};

export default function Page() {
  return <StoresView />;
}
