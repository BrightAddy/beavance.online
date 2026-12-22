"use client";

import Link from "next/link";

const icons = {
  home: "M3.500 10.500 12 3.500l8.500 7V20a.5.5 0 0 1-.5.5h-5.500v-6h-5v6H4a.5.5 0 0 1-.5-.5z",
  shop: "M5.500 8.500h13l1 12h-15zM8.500 11V7a3.500 3.500 0 0 1 7 0v4",
  search: "M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13ZM15.500 15.500 20.500 20.500",
  sell: "M4 9.500 5.500 4h13L20 9.500M4 9.500a2.700 2.700 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0 2.700 2.700 0 0 0 5.300 0M5.500 12.500v8h13v-8",
};

function Icon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

const item = "flex min-h-14 cursor-pointer flex-col items-center justify-center gap-0.5 text-xs font-medium";

/** Phone navigation, like an app. */
export function BottomBar() {
  return (
    <nav
      aria-label="Quick links"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <Link href="/" className={item}>
        <Icon path={icons.home} />
        Home
      </Link>
      <Link href="/#shop" className={item}>
        <Icon path={icons.shop} />
        Shop
      </Link>
      <button type="button" className={item} onClick={() => document.getElementById("search")?.focus()}>
        <Icon path={icons.search} />
        Search
      </button>
      <Link href="/#sell" className={item}>
        <Icon path={icons.sell} />
        Sell
      </Link>
    </nav>
  );
}
