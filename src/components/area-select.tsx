"use client";

import { usePathname, useRouter } from "next/navigation";
import { places } from "@/lib/catalogue";
import { Icon } from "./icons";
import { useShop } from "./shop-context";

/** Narrows the shop to one area. Uses the phone's own picker. */
export function AreaSelect() {
  const { place, setPlace, setFilter, setQuery } = useShop();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <label className="relative flex h-11 shrink-0 items-center rounded-full border border-line hover:border-ink has-focus-visible:outline-3 has-focus-visible:outline-palm">
      <Icon name="pin" className="pointer-events-none absolute left-3 size-5" />
      <span className="sr-only">Area</span>
      <select
        // The homepage always shows every area.
        value={pathname === "/" ? "" : place}
        onChange={(event) => {
          setPlace(event.target.value);
          if (pathname === "/") {
            setFilter("All");
            setQuery("");
            router.push("/shop");
          }
        }}
        className="h-full cursor-pointer appearance-none rounded-full bg-transparent pl-9 pr-9 text-base font-medium outline-none"
      >
        <option value="">All areas</option>
        {places.map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
      <Icon name="down" className="pointer-events-none absolute right-3 size-4" />
    </label>
  );
}
