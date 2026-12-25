"use client";

import Link from "next/link";
import { releaseAfterClick } from "@/lib/pointer";
import { Icon } from "./icons";
import { useShop } from "./shop-context";
import { CartBadge } from "./site-header";

const item = "relative flex min-h-15 cursor-pointer flex-col items-center justify-center gap-0.5 text-xs font-medium";

/** Phone navigation, like an app. */
export function BottomBar() {
  const { cartCount, setCartOpen, setMenuOpen } = useShop();

  return (
    <nav
      aria-label="Quick links"
      onClick={releaseAfterClick}
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <Link href="/" className={item}>
        <Icon name="home" />
        Home
      </Link>
      <button type="button" className={item} onClick={() => setMenuOpen(true)}>
        <Icon name="categories" />
        Categories
      </button>
      <Link href="/stores" className={item}>
        <Icon name="stores" />
        Stores
      </Link>
      <button type="button" className={item} onClick={() => setCartOpen(true)}>
        <span className="relative">
          <Icon name="cart" />
          {cartCount > 0 && <CartBadge count={cartCount} />}
        </span>
        Cart
      </button>
      <Link href="/#sell" className={item}>
        <Icon name="sell" />
        Sell
      </Link>
    </nav>
  );
}
