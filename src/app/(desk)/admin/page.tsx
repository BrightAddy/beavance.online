import type { Metadata } from "next";
import { Admin } from "@/components/desk/admin";

export const metadata: Metadata = { title: "Control page" };

export default function Page() {
  return <Admin />;
}
