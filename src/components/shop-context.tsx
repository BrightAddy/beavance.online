"use client";

import { createContext, useContext, useState } from "react";
import type { Category } from "@/lib/products";

export type Filter = "All" | Category;

type Shop = {
  query: string;
  setQuery: (query: string) => void;
  filter: Filter;
  setFilter: (filter: Filter) => void;
};

const ShopContext = createContext<Shop | null>(null);

/** Holds the search and category, so they survive moving between pages. */
export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  return <ShopContext value={{ query, setQuery, filter, setFilter }}>{children}</ShopContext>;
}

export function useShop() {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("useShop must be used inside ShopProvider");
  return shop;
}
