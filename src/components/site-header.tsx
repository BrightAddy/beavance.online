"use client";

import Link from "next/link";
import { categories, categoryPhotos, formatCedi } from "@/lib/catalogue";
import { sellHref, sellingOpen } from "@/lib/database";
import { bargainPrice } from "@/lib/picks";
import { releaseAfterClick } from "@/lib/pointer";
import { CategoryLink } from "./category-link";
import { CategoryMenu } from "./category-menu";
import { Icon } from "./icons";
import { Logo } from "./logo";
import { Photo } from "./photo";
import { SearchBox } from "./search-box";
import { Sheet } from "./sheet";
import { useShop } from "./shop-context";

const link = "flex h-18 items-center whitespace-nowrap px-3 font-medium underline-offset-4 hover:underline";
const tab = "flex h-11 shrink-0 items-center border-b-3 border-transparent px-3 font-medium aria-[current=true]:border-white";

const moreLinks = [
  // Lives are samples until sellers can connect their own.
  ...(sellingOpen ? [] : [{ href: "/#lives", label: "Lives" }]),
  { href: "/#budget", label: `Under ${formatCedi(bargainPrice)}` },
  { href: "/stores", label: "Stores" },
];

export function SiteHeader() {
  const { cartCount, menuOpen, setMenuOpen } = useShop();
  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <p className="bg-ink px-4 py-1.5 text-center text-sm text-white">{sellingOpen ? "Buying opens soon. Have a look at what is coming." : "Opening soon. Items and stores are samples."}</p>
      {/* On phones the logo row scrolls away and the search stays. */}
      <header className="sticky -top-14 z-30 bg-palm text-white [--dot:var(--color-white)] [--focus:var(--color-white)] lg:top-0" onClick={releaseAfterClick}>
        <div className="shell flex flex-wrap items-center lg:h-18 lg:flex-nowrap">
          <Link href="/" aria-label="Beavance home" className="flex h-14 items-center lg:mr-4">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden lg:flex">
            <CategoryMenu className={link} />
            {moreLinks.map(({ href, label }) => (
              <Link key={href} href={href} className={link}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="order-last w-full pb-2.5 lg:order-none lg:ml-3 lg:w-auto lg:flex-1 lg:pb-0">
            <SearchBox />
          </div>
          <Link href={sellHref} className="ml-auto flex h-11 items-center px-3 font-medium underline-offset-4 hover:underline lg:ml-2">
            Sell
          </Link>
          {sellingOpen && (
            <Link href="/orders" className="hidden h-11 items-center px-3 font-medium underline-offset-4 hover:underline lg:flex">
              Orders
            </Link>
          )}
          <Link
            href="/cart"
            aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
            className="relative -mr-2 flex h-11 items-center gap-2 px-2 font-medium"
          >
            <Icon name="cart" className="size-7" />
            <span className="hidden lg:inline">Cart</span>
            {cartCount > 0 && <CartBadge count={cartCount} />}
          </Link>
        </div>
      </header>
      <nav aria-label="Categories" className="bg-palm text-white [--focus:var(--color-white)] lg:hidden">
        <div className="flex overflow-x-auto px-1 [scrollbar-width:none] sm:px-3">
          <CategoryLink category="All" className={tab}>
            All
          </CategoryLink>
          {categories.map((category) => (
            <CategoryLink key={category} category={category} className={tab}>
              {category}
            </CategoryLink>
          ))}
        </div>
      </nav>

      <Sheet open={menuOpen} onClose={closeMenu} label="Categories" side="left">
        {/* Any link tapped in here closes the menu. */}
        <div className="flex-1 overflow-y-auto p-4" onClick={(event) => (event.target as Element).closest("a") && closeMenu()}>
          <h2 className="py-1.5 text-2xl font-semibold tracking-tight">Categories</h2>
          <ul className="mt-4 grid grid-cols-3 gap-x-3 gap-y-5">
            {categories.map((category) => (
              <li key={category}>
                <CategoryLink category={category} className="block text-center text-sm font-medium leading-tight">
                  <span className="mb-2 block aspect-square overflow-hidden rounded-full bg-mist">
                    <Photo name={categoryPhotos[category]} alt="" sizes="100px" />
                  </span>
                  {category}
                </CategoryLink>
              </li>
            ))}
          </ul>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {[{ href: "/shop", label: "All products" }, ...moreLinks].map(({ href, label }) => (
              <li key={href}>
                {href === "/shop" ? (
                  <CategoryLink category="All" className="flex h-13 items-center justify-between text-lg font-medium">
                    {label}
                    <Icon name="right" className="size-5" />
                  </CategoryLink>
                ) : (
                  <Link href={href} className="flex h-13 items-center justify-between text-lg font-medium">
                    {label}
                    <Icon name="right" className="size-5" />
                  </Link>
                )}
              </li>
            ))}
          </ul>
          <Link href={sellHref} className="button mt-6 w-full">
            Sell on Beavance
          </Link>
        </div>
      </Sheet>
    </>
  );
}

export function CartBadge({ count }: { count: number }) {
  return (
    <span className="absolute left-5 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-live px-1 text-xs font-bold text-white ring-2 ring-white">
      {count}
    </span>
  );
}
