import type { Metadata } from "next";
import { ProblemDesk } from "@/components/desk/problem-desk";

export const metadata: Metadata = { title: "Problems with orders" };

export default function Page() {
  return <ProblemDesk />;
}
