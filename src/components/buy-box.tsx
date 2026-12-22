"use client";

import { useRef, useState } from "react";
import { formatCedi, type Product } from "@/lib/catalogue";
import { useShop } from "./shop-context";

export function BuyBox({ product, stickyOnPhone }: { product: Product; stickyOnPhone?: boolean }) {
  const { addToCart, setCartOpen, setPreview } = useShop();
  const [choice, setChoice] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [added, setAdded] = useState(false);
  const choices = useRef<HTMLFieldSetElement>(null);
  const { options } = product;

  function add() {
    if (options && !choice) {
      setMissing(true);
      choices.current?.scrollIntoView({ block: "center" });
      return;
    }
    addToCart(product.slug, choice);
    setAdded(true);
  }

  return (
    <div className={stickyOnPhone ? "max-md:contents" : undefined}>
      {options && (
        <fieldset ref={choices} aria-describedby={missing ? "choice-missing" : undefined}>
          <legend className="font-medium">{options.label}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {options.values.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={choice === value}
                onClick={() => {
                  setChoice(value);
                  setMissing(false);
                  setAdded(false);
                }}
                className="h-12 min-w-13 cursor-pointer rounded-md border border-line px-4 font-medium hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
              >
                {value}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <p id="choice-missing" role="alert" className="mt-2 font-medium text-alert empty:hidden">
        {missing && `Choose a ${options?.label.toLowerCase()} first`}
      </p>
      <div className={`mt-1 bg-white py-3 ${stickyOnPhone ? "max-md:sticky max-md:-bottom-6" : ""}`}>
        <button
          type="button"
          onClick={() => {
            if (!added) return add();
            setPreview(null);
            setCartOpen(true);
          }}
          className={`button h-14 w-full text-lg ${added ? "bg-ink hover:bg-ink" : ""}`}
        >
          {added ? "Added. View cart" : "Add to cart"}
          {stickyOnPhone && !added && <span className="ml-2 md:hidden">{formatCedi(product.price)}</span>}
        </button>
      </div>
    </div>
  );
}
