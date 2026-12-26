import Link from "next/link";

/** For an item or store that is no longer on Beavance. */
export function GonePage() {
  return (
    <main className="shell grid min-h-[60svh] place-content-center py-16 text-center">
      <h1 className="heading">This is no longer on Beavance</h1>
      <p className="mt-2 text-lg text-muted">It may have been sold or taken down.</p>
      <Link href="/shop" className="button mx-auto mt-6">
        See what is on sale
      </Link>
    </main>
  );
}
