import type { Metadata } from "next";
import Link from "next/link";
import { commissionPercent } from "@/lib/seller/commission";

export const metadata: Metadata = {
  title: "Seller terms",
  description: "The terms for selling on Beavance.",
  alternates: { canonical: "/terms" },
  robots: { index: true },
};

/** Promises made in Beavance's name, so agree any change with the owner first. */
const terms = [
  `Opening a store and adding items is free. Beavance keeps ${commissionPercent}% of each sale made on the site.`,
  "Sell only what you have and are allowed to sell. No fakes, stolen goods or anything against the law.",
  "Show the real item in your photos, with the true price and an honest description.",
  "Keep your stock right. When something sells somewhere else, tap Sold straight away.",
  "We check every store before it opens. We can pause a store or take down an item that breaks these terms.",
  "Shoppers do not see your full name or phone number.",
  "Shoppers cannot pay on Beavance yet. Before they can, we will add terms for payouts, delivery and refunds.",
];

export default function Page() {
  return (
    <div className="mx-auto max-w-xl py-8 md:py-12">
      <h1 className="heading">Seller terms</h1>
      <p className="mt-3 text-muted">By opening a store on Beavance, you agree to these.</p>
      <ol className="mt-6 list-decimal space-y-4 pl-6 text-lg leading-snug marker:font-semibold marker:text-palm">
        {terms.map((term) => (
          <li key={term} className="pl-2">
            {term}
          </li>
        ))}
      </ol>
      <Link href="/sell" className="button mt-9 h-14 w-full text-lg">
        Go to your store
      </Link>
    </div>
  );
}
