"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getProduct, type Category, type Product } from "@/lib/catalogue";

export type Filter = "All" | Category;

export type CartLine = { slug: string; option: string | null; quantity: number };

type Shop = {
  query: string;
  setQuery: (query: string) => void;
  filter: Filter;
  setFilter: (filter: Filter) => void;
  /** Only show stores in this area, such as Circle. Empty for all of Ghana. */
  place: string;
  setPlace: (place: string) => void;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  /** The item open in the quick preview. */
  preview: Product | null;
  setPreview: (product: Product | null) => void;
  cart: CartLine[];
  cartCount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (slug: string, option: string | null) => void;
  /** A quantity of 0 removes the line. */
  setQuantity: (line: CartLine, quantity: number) => void;
};

const ShopContext = createContext<Shop | null>(null);
const storageKey = "beavance-cart";

function readCart(): CartLine[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (!Array.isArray(saved)) return [];
    // Drop anything damaged, and items that are no longer sold.
    return saved.filter(
      (line) => line && getProduct(line.slug) && Number.isInteger(line.quantity) && line.quantity > 0,
    );
  } catch {
    return [];
  }
}

const sameLine = (a: CartLine, b: CartLine) => a.slug === b.slug && a.option === b.option;

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [place, setPlace] = useState("");
  const [preview, setPreview] = useState<Product | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  // null until the saved cart has been read, so an empty cart never overwrites it.
  const [lines, setLines] = useState<CartLine[] | null>(null);

  useEffect(() => {
    setLines(readCart());
    // Keep the cart the same in every open tab.
    const onStorage = (event: StorageEvent) => event.key === storageKey && setLines(readCart());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const change = useCallback((update: (lines: CartLine[]) => CartLine[]) => {
    setLines((current) => {
      const next = update(current ?? readCart());
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Storage is full or blocked. The cart still works until the page closes.
      }
      return next;
    });
  }, []);

  const value = useMemo<Shop>(() => {
    const cart = lines ?? [];
    return {
      query,
      setQuery,
      filter,
      setFilter,
      place,
      setPlace,
      menuOpen,
      setMenuOpen,
      preview,
      setPreview,
      cart,
      cartCount: cart.reduce((total, line) => total + line.quantity, 0),
      cartOpen,
      setCartOpen,
      addToCart: (slug, option) =>
        change((current) => {
          const added = { slug, option, quantity: 1 };
          return current.some((line) => sameLine(line, added))
            ? current.map((line) => (sameLine(line, added) ? { ...line, quantity: line.quantity + 1 } : line))
            : [...current, added];
        }),
      setQuantity: (target, quantity) =>
        change((current) =>
          quantity > 0
            ? current.map((line) => (sameLine(line, target) ? { ...line, quantity } : line))
            : current.filter((line) => !sameLine(line, target)),
        ),
    };
  }, [query, filter, place, menuOpen, preview, cartOpen, lines, change]);

  return <ShopContext value={value}>{children}</ShopContext>;
}

export function useShop() {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("useShop must be used inside ShopProvider");
  return shop;
}
