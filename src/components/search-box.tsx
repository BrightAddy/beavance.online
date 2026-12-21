"use client";

import { useSearch } from "./search-context";

export function SearchBox() {
  const { query, setQuery } = useSearch();

  return (
    <form
      role="search"
      className="relative w-full"
      onSubmit={(event) => {
        event.preventDefault();
        document.getElementById("shop")?.scrollIntoView();
      }}
    >
      <svg
        viewBox="0 0 20 20"
        className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 stroke-muted"
        fill="none"
        strokeWidth="1.800"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="9" cy="9" r="5.500" />
        <path d="m13.200 13.200 3.800 3.800" />
      </svg>
      <input
        type="search"
        enterKeyHint="search"
        aria-label="Search products"
        placeholder="Search products"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="h-11 w-full rounded-lg border border-line bg-mist pl-11 pr-3 text-base placeholder:text-muted"
      />
    </form>
  );
}
