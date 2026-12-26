"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCatalogue } from "./catalogue-context";
import { PillSelect } from "./pill-select";
import { useShop } from "./shop-context";

/** Narrows the shop to one area. */
export function AreaSelect() {
  const { places } = useCatalogue();
  const { place, setPlace, setFilter, setQuery } = useShop();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <PillSelect
      label="Area"
      icon="pin"
      // The homepage always shows every area.
      value={pathname === "/" ? "" : place}
      onChange={(value) => {
        setPlace(value);
        if (pathname === "/") {
          setFilter("All");
          setQuery("");
          router.push("/shop");
        }
      }}
    >
      <option value="">All areas</option>
      {places.map((name) => (
        <option key={name}>{name}</option>
      ))}
    </PillSelect>
  );
}
