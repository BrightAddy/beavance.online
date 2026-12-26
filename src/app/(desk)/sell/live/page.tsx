import type { Metadata } from "next";
import { LiveScreen } from "@/components/desk/live-screen";

export const metadata: Metadata = { title: "Live screen" };

export default function Page() {
  return <LiveScreen />;
}
