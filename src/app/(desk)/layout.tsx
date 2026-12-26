import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeskHeader } from "@/components/desk/desk-header";
import { sellingOpen } from "@/lib/database";

export const metadata: Metadata = { robots: { index: false } };

/** Everything around the seller and admin pages. They only exist once there is a database. */
export default function DeskLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!sellingOpen) notFound();
  return (
    <>
      <DeskHeader />
      <main className="mx-auto min-h-[80svh] max-w-5xl px-4 sm:px-6">{children}</main>
    </>
  );
}
