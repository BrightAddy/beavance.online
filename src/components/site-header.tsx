"use client";

import Link from "next/link";
import { useState } from "react";
import { categories } from "@/lib/catalogue";
import { releaseAfterClick } from "@/lib/pointer";
import { CategoryLink } from "./category-link";
import { Icon } from "./icons";
import { Logo } from "./logo";
import { SearchBox } from "./search-box";
import { Sheet } from "./sheet";
import { useShop } from "./shop-context";

const tab = "flex h-12 shrink-0 items-center px-3.5 font-medium border-b-3 border-transparent hover:border-white/50 aria-[current=true]:border-white";

export function SiteHeader() {
  const { cartCount, setCartOpen } = useShop();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <p className="bg-ink px-4 py-1.5 text-center text-sm text-white">Opening soon. Items and stores are samples.</p>
      <header className="sticky top-0 z-30 bg-white" onClick={releaseAfterClick}>
        <div className="shell flex h-16 items-center gap-3 lg:gap-8">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="-ml-2.5 grid size-11 cursor-pointer place-items-center lg:hidden"
          >
            <Icon name="menu" className="size-7" />
          </button>
          <Link href="/" aria-label="Beavance home">
            <Logo />
          </Link>
          <div className="hidden max-w-xl flex-1 lg:block">
            <SearchBox />
          </div>
          <Link href="/#sell" className="ml-auto hidden py-2.5 font-medium hover:underline lg:block">
            Sell on Beavance
          </Link>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
            className="relative -mr-2 ml-auto flex h-11 cursor-pointer items-center gap-2 px-2 font-medium lg:ml-0"
          >
            <Icon name="cart" className="size-7" />
            <span className="hidden lg:inline">Cart</span>
            {cartCount > 0 && <CartBadge count={cartCount} />}
          </button>
        </div>
        <nav aria-label="Main" className="bg-palm text-white">
          <div className="shell flex overflow-x-auto [scrollbar-width:none]">
            <CategoryLink category="All" className={`${tab} -ml-3.5`}>
              All
            </CategoryLink>
            <Link href="/stores" className={tab}>
              Stores
            </Link>
            <Link href="/#lives" className={tab}>
              Lives
            </Link>
            {categories.map((category) => (
              <CategoryLink key={category} category={category} className={tab}>
                {category}
              </CategoryLink>
            ))}
          </div>
        </nav>
      </header>

      <Sheet open={menuOpen} onClose={closeMenu} label="Menu" side="left">
        {/* Any link tapped in here closes the menu. */}
        <div className="flex-1 overflow-y-auto p-5" onClick={(event) => (event.target as Element).closest("a") && closeMenu()}>
          <Logo />
          <nav aria-label="Menu" className="mt-7">
            <CategoryLink category="All" className="block py-2 text-xl font-semibold">
              All products
            </CategoryLink>
            <Link href="/stores" className="block py-2 text-xl font-semibold">
              Stores
            </Link>
            <Link href="/#lives" className="block py-2 text-xl font-semibold">
              Lives
            </Link>
            <h2 className="mt-6 text-sm text-muted">Categories</h2>
            {categories.map((category) => (
              <CategoryLink key={category} category={category} className="block py-2 text-xl font-semibold">
                {category}
              </CategoryLink>
            ))}
            <Link href="/#sell" className="button mt-7 w-full">
              Sell on Beavance
            </Link>
          </nav>
        </div>
      </Sheet>
    </>
  );
}

export function CartBadge({ count }: { count: number }) {
  return (
    <span className="absolute left-5 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-live px-1 text-xs font-bold text-white">
      {count}
    </span>
  );
}
