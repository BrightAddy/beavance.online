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
      <input
        type="search"
        enterKeyHint="search"
        autoFocus={autoFocus}
        aria-label="Search items and stores"
        placeholder="Search items and stores"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="h-11 w-full rounded-full bg-white pl-5 pr-14 text-base text-ink placeholder:text-muted"
      />
      <button type="submit" aria-label="Search" className="absolute inset-y-1 right-1 grid w-12 cursor-pointer place-items-center rounded-full bg-ink text-white">
        <Icon name="search" className="size-5" />
      </button>
    </form>
  );
}
