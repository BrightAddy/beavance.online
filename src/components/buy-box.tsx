"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatCedi, isSoldOut, type Product } from "@/lib/catalogue";
import { useStock } from "@/lib/use-stock";
import { QuantitySelect } from "./quantity-select";
import { useShop } from "./shop-context";

/** Keeps the button in view on phones: at the foot of the preview, or above the bottom bar on an item's page. */
const sticky = {
  preview: "max-md:-bottom-6",
  page: "max-md:bottom-[calc(3.750rem+env(safe-area-inset-bottom))] max-md:z-10",
};

export function BuyBox({ product, place }: { product: Product; place: keyof typeof sticky }) {
  const router = useRouter();
  const { addToCart, setPreview } = useShop();
  const [choice, setChoice] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [missing, setMissing] = useState(false);
  const [added, setAdded] = useState(false);
  const choices = useRef<HTMLFieldSetElement>(null);
  const { options } = product;
  const stock = useStock(product);
  const soldOut = isSoldOut({ ...product, stock });
  /** How many are left of what is chosen. Samples never run out. */
  const left = !stock ? Infinity : options && !choice ? Math.max(...Object.values(stock)) : (stock[choice ?? ""] ?? 0);

  // Someone else bought it while this shopper was deciding.
  useEffect(() => {
    if (choice && left === 0) setChoice(null);
    else if (left > 0 && quantity > left) setQuantity(left);
  }, [choice, left, quantity]);

  function add() {
    if (options && !choice) {
      setMissing(true);
      choices.current?.scrollIntoView({ block: "center" });
      return;
    }
    addToCart(product.slug, choice, quantity);
    setAdded(true);
  }

  return (
    <div className="max-md:contents">
      {options && (
        <fieldset ref={choices} aria-describedby={missing ? "choice-missing" : undefined}>
          <legend className="font-medium">{options.label}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {options.values.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={choice === value}
                disabled={stock && !stock[value]}
                onClick={() => {
                  setChoice(value);
                  setMissing(false);
                  setAdded(false);
                }}
                className="h-12 min-w-13 cursor-pointer rounded-md border border-line px-4 font-medium hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white disabled:cursor-not-allowed disabled:border-line disabled:bg-mist disabled:text-muted disabled:line-through"
              >
                {value}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {place === "page" && !soldOut && (
        <div className={options ? "mt-4" : undefined}>
          <p className="mb-2 font-medium" aria-hidden="true">
            Quantity
          </p>
          <QuantitySelect
            label="Quantity"
            value={quantity}
            limit={left}
            onChange={(value) => {
              setQuantity(value);
              setAdded(false);
            }}
            className="w-24"
          />
        </div>
      )}
      <p role="status" className="mt-2 font-medium text-alert empty:hidden">
        {!soldOut && left <= 3 && (!options || choice) && `Only ${left} left`}
      </p>
      <p id="choice-missing" role="alert" className="mt-2 font-medium text-alert empty:hidden">
        {missing && `Choose a ${options?.label.toLowerCase()} first`}
      </p>
      <div className={`mt-1 bg-white py-3 max-md:sticky ${sticky[place]}`}>
        <button
          type="button"
          disabled={soldOut && !added}
          onClick={() => {
            if (!added) return add();
            setPreview(null);
            router.push("/cart");
          }}
          className={`button h-14 w-full text-lg disabled:cursor-not-allowed disabled:bg-mist disabled:text-muted ${added ? "bg-ink hover:bg-ink" : ""}`}
        >
          {added ? "Added. View cart" : soldOut ? "Sold out" : "Add to cart"}
          {!added && !soldOut && <span className="ml-2 md:hidden">{formatCedi(product.price)}</span>}
        </button>
      </div>
    </div>
  );
}
