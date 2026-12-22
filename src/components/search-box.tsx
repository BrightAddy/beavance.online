"use client";

import { usePathname, useRouter } from "next/navigation";
import { Icon } from "./icons";
import { useShop } from "./shop-context";

export function SearchBox({ autoFocus = false }: { autoFocus?: boolean }) {
  const { query, setQuery, setFilter } = useShop();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <form
      role="search"
      className="relative w-full"
      onSubmit={(event) => {
        event.preventDefault();
        setFilter("All");
        if (pathname !== "/shop") router.push("/shop");
        // Puts the phone keyboard away so the results show.
        (document.activeElement as HTMLElement | null)?.blur();
      }}
    >
      <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2" />
      <input
        type="search"
        enterKeyHint="search"
        autoFocus={autoFocus}
        aria-label="Search items and stores"
        placeholder="Search items and stores"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="h-12 w-full rounded-full bg-mist pl-12 pr-4 text-base placeholder:text-muted"
      />
    </form>
  );
}
