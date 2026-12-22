"use client";

import { useState } from "react";
import type { Product } from "@/lib/products";

/** Size choice and sharing. Adding to a cart arrives with the full shop. */
export function BuyBox({ product }: { product: Product }) {
  const [choice, setChoice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // The person closed the share sheet, or the browser blocked copying.
    }
  }

  return (
    <>
      {product.options && (
        <fieldset className="mt-8">
          <legend className="font-medium">{product.options.label}</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {product.options.values.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={choice === value}
                onClick={() => setChoice(value)}
                className="h-12 min-w-14 cursor-pointer rounded-md border border-line px-4 font-medium hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
              >
                {value}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div className="mt-8 grid grid-cols-[1fr_auto] gap-3">
        <button type="button" disabled className="h-14 rounded-full bg-mist px-6 text-lg font-semibold text-muted">
          Buying opens soon
        </button>
        <button type="button" onClick={share} className="button h-14 px-8 text-lg">
          {copied ? "Link copied" : "Share"}
        </button>
      </div>
    </>
  );
}
