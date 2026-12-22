"use client";

import Link from "next/link";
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
  const { setFilter, setQuery } = useShop();

  return (
    <Link
      href="/#shop"
      className={className}
      onClick={() => {
        setFilter(category);
        setQuery("");
      }}
    >
      {children}
    </Link>
  );
}
