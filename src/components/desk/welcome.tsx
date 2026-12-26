import Link from "next/link";
import { commissionPercent } from "@/lib/seller/commission";
import { SignIn } from "./sign-in";

/** What a seller sees before signing in. */
export function Welcome() {
  return (
    <div className="grid gap-8 py-8 md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-x-16 md:py-16">
      <div>
        <h1 className="title">Open your store</h1>
        <p className="mt-4 max-w-md text-lg leading-snug">
          Put what you show on your lives in one place, with prices people can see and a link you can share.
        </p>
      </div>
      <section aria-labelledby="sign-in" className="md:row-span-2 md:self-start md:rounded-lg md:border md:border-line md:p-8">
        <h2 id="sign-in" className="mb-4 text-xl font-semibold tracking-tight">
          Start or sign in
        </h2>
        <SignIn />
      </section>
      <div className="max-w-md">
        <p className="text-lg leading-snug">
          Opening a store is free. Beavance keeps {commissionPercent}% of each sale.{" "}
          <Link href="/terms" className="font-medium underline underline-offset-4">
            Read the seller terms
          </Link>
        </p>
        <p className="mt-4 text-muted">Shoppers can pay on Beavance soon. Set up your store now so you are ready.</p>
      </div>
    </div>
  );
}
