import Link from "next/link";
import { categories } from "@/lib/catalogue";
import { sellHref, sellingOpen } from "@/lib/database";
import { CategoryLink } from "./category-link";
import { LogoMark } from "./logo";

export function SiteFooter() {
  return (
    <footer className="bg-ink pb-24 text-white lg:pb-0">
      <div className="shell grid gap-12 py-14 md:grid-cols-[1fr_auto_auto] md:gap-20 lg:py-20">
        <div>
          <LogoMark className="h-14 w-auto" />
          <p className="mt-6 max-w-xs text-lg text-white/75">Ghana’s live sellers, in one place.</p>
        </div>
        <nav aria-label="Shop by category" className="columns-2 gap-12 md:columns-1">
          {categories.map((category) => (
            <CategoryLink key={category} category={category} className="block py-1.5 text-white/75 hover:text-white">
              {category}
            </CategoryLink>
          ))}
        </nav>
        <nav aria-label="Beavance">
          <Link href="/stores" className="block py-1.5 text-white/75 hover:text-white">
            All stores
          </Link>
          {sellingOpen && (
            <Link href="/orders" className="block py-1.5 text-white/75 hover:text-white">
              My orders
            </Link>
          )}
          {!sellingOpen && (
            <Link href="/#lives" className="block py-1.5 text-white/75 hover:text-white">
              Shop the lives
            </Link>
          )}
          <Link href={sellHref} className="block py-1.5 text-white/75 hover:text-white">
            Sell on Beavance
          </Link>
        </nav>
        <p className="border-t border-white/20 pt-6 text-sm text-white/75 md:col-span-3">© 2026 Beavance. Made for Ghana. Place names ©{" "}
          <a href="https://www.openstreetmap.org/copyright" className="underline underline-offset-4 hover:text-white">
            OpenStreetMap contributors
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
