import Link from "next/link";
import { Logo } from "@/components/logo";

/** The plain bar above the seller and admin pages. */
export function DeskHeader() {
  return (
    <header className="bg-palm text-white [--dot:var(--color-white)] [--focus:var(--color-white)]">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link href="/" aria-label="Beavance home" className="flex h-12 items-center">
          <Logo />
        </Link>
        <Link href="/" className="flex h-11 items-center px-2 font-medium underline-offset-4 hover:underline">
          Go to the shop
        </Link>
      </div>
    </header>
  );
}
