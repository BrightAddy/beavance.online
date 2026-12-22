import Link from "next/link";
import { categories } from "@/lib/products";
import { CategoryLink } from "./category-link";
import { Logo } from "./logo";
import { SearchBox } from "./search-box";

export function SiteHeader() {
  return (
    <>
      <p className="bg-ink px-4 py-2 text-center text-sm text-white">
        Opening soon in Ghana. Items and shops shown are samples.
      </p>
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="shell flex flex-wrap items-center gap-x-8 gap-y-3 py-3 lg:flex-nowrap">
          <Link href="/" aria-label="Beavance home">
            <Logo />
          </Link>
          <nav aria-label="Categories" className="hidden items-center gap-6 lg:flex">
            {categories.map((category) => (
              <CategoryLink key={category} category={category} className="py-2.5 font-medium hover:text-palm">
                {category}
              </CategoryLink>
            ))}
          </nav>
          <Link href="/#sell" className="ml-auto py-2.5 font-medium hover:text-palm lg:order-last lg:ml-0 lg:shrink-0">
            Sell on Beavance
          </Link>
          <div className="w-full lg:ml-auto lg:max-w-xs">
            <SearchBox />
          </div>
        </div>
      </header>
    </>
  );
}
