"use client";

import { createContext, useContext, useState } from "react";

type Search = { query: string; setQuery: (query: string) => void };

const SearchContext = createContext<Search | null>(null);

export function SearchProvider({ children }: { children: React.ReactNode }) {
  const [query, setQuery] = useState("");
  return <SearchContext value={{ query, setQuery }}>{children}</SearchContext>;
}

export function useSearch() {
  const search = useContext(SearchContext);
  if (!search) throw new Error("useSearch must be used inside SearchProvider");
  return search;
}
