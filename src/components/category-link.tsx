"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useShop, type Filter } from "./shop-context";

/** Opens the product list with one category chosen. */
export function CategoryLink({
  category,
  className,
  children,
}: {
  category: Filter;
  className?: string;
  children: React.ReactNode;
}) {
  const { filter, setFilter, setQuery } = useShop();
  const chosen = usePathname() === "/shop" && filter === category;

  return (
    <Link
      href="/shop"
      className={className}
      aria-current={chosen || undefined}
      onClick={() => {
        setFilter(category);
        setQuery("");
      }}
    >
      {children}
    </Link>
  );
}
