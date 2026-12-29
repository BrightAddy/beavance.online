import type { Metadata } from "next";
import { Stores } from "@/components/desk/admin";

export const metadata: Metadata = { title: "Control page" };

export default function Page() {
  return <Stores />;
}
