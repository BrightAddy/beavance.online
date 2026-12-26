"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { categories, type Category } from "@/lib/catalogue";
import { useCatalogue } from "./catalogue-context";
import { CategoryLink } from "./category-link";
import { Icon } from "./icons";
import { Photo } from "./photo";

/** The Categories button on computers. Its panel lists every category, with items from the one pointed at. */
export function CategoryMenu({ className }: { className: string }) {
  const { products } = useCatalogue();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<Category>(categories[0]);
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => !wrapper.current?.contains(event.target as Node) && setOpen(false);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={wrapper}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onBlur={(event) => event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        // A mouse has already opened the panel by pointing, so only the keyboard closes it here.
        onClick={(event) => setOpen(event.detail > 0 || !open)}
        className={`${className} cursor-pointer gap-1`}
      >
        Categories
        <Icon name="down" className="size-4" />
      </button>
      {open && (
        <div
          className="absolute inset-x-0 top-full border-b border-line bg-white text-ink"
          onClick={(event) => (event.target as Element).closest("a") && setOpen(false)}
        >
          <div className="shell grid grid-cols-[15rem_1fr] gap-8 py-5">
            <ul className="border-r border-line pr-5">
              {categories.map((category) => (
                <li key={category} onMouseEnter={() => setShown(category)} onFocus={() => setShown(category)}>
                  <CategoryLink
                    category={category}
                    className={`flex h-11 items-center justify-between rounded-md px-3 font-medium ${shown === category ? "bg-mist text-palm" : ""}`}
                  >
                    {category}
                    <Icon name="right" className="size-4" />
                  </CategoryLink>
                </li>
              ))}
            </ul>
            <ul className="grid grid-cols-6 content-start gap-4">
              {products
                .filter((product) => product.category === shown)
                .slice(0, 6)
                .map((product) => (
                  <li key={product.slug}>
                    <Link href={`/product/${product.slug}`} className="group block text-center text-sm leading-tight">
                      <span className="mb-2 block aspect-square overflow-hidden rounded-full bg-mist">
                        <Photo name={product.photos[0]} alt="" sizes="150px" className="zoom" />
                      </span>
                      {product.name}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
