"use client";

import { categories, categoryPhotos } from "@/lib/catalogue";
import { Photo } from "./photo";
import type { Filter } from "./shop-context";

const chip =
  "flex h-12 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-line bg-white pr-4 font-medium hover:border-ink aria-pressed:border-palm aria-pressed:bg-palm aria-pressed:text-white";

/** Changes the list below it to one kind of item. */
export function CategoryChips({ value, onChange }: { value: Filter; onChange: (value: Filter) => void }) {
  return (
    <div role="group" aria-label="Kind of item" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0">
      <button type="button" aria-pressed={value === "All"} onClick={() => onChange("All")} className={`${chip} pl-4`}>
        All
      </button>
      {categories.map((category) => (
        <button key={category} type="button" aria-pressed={value === category} onClick={() => onChange(category)} className={`${chip} pl-1`}>
          <span className="size-9.5 shrink-0 overflow-hidden rounded-full bg-mist">
            <Photo name={categoryPhotos[category]} alt="" sizes="38px" />
          </span>
          {category}
        </button>
      ))}
    </div>
  );
}
