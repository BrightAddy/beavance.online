"use client";

import { useRouter } from "next/navigation";
import { useShop } from "./shop-context";

export function SearchBox() {
  const { query, setQuery, setFilter } = useShop();
  const router = useRouter();

  return (
    <form
      role="search"
      className="relative w-full"
      onSubmit={(event) => {
        event.preventDefault();
        setFilter("All");
        router.push("/#shop");
      }}
    >
      <svg
        viewBox="0 0 20 20"
        className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 stroke-ink"
        fill="none"
        strokeWidth="1.600"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="9" cy="9" r="5.500" />
        <path d="m13.200 13.200 3.800 3.800" />
      </svg>
      <input
        id="search"
        type="search"
        enterKeyHint="search"
        aria-label="Search products and shops"
        placeholder="Search products and shops"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="h-11 w-full rounded-full bg-mist pl-12 pr-4 text-base placeholder:text-muted"
      />
    </form>
  );
}
