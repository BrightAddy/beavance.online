"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CartLine } from "@/lib/cart";
import type { Category, Product } from "@/lib/catalogue";
import { useCatalogue } from "./catalogue-context";

export type Filter = "All" | Category;

export type Sort = "picked" | "low" | "high";

type Shop = {
  query: string;
  setQuery: (query: string) => void;
  filter: Filter;
  setFilter: (filter: Filter) => void;
  sort: Sort;
  setSort: (sort: Sort) => void;
  /** The homepage list keeps its category and length while someone looks at an item. */
  feedFilter: Filter;
  feedLimit: number;
  setFeed: (filter: Filter, limit: number) => void;
  /** Goes back to the last page that was not an item, or to the shop if there was none. */
  leaveItem: () => void;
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
  /** False until the saved cart has been read. */
  cartReady: boolean;
  addToCart: (slug: string, option: string | null, quantity?: number) => void;
  /** A quantity of 0 removes the line. */
  setQuantity: (line: CartLine, quantity: number) => void;
  /** Chooses lines to buy now, or leaves them for later. */
  setLater: (lines: CartLine[], later: boolean) => void;
  /** Takes out what was just bought. */
  removeLines: (bought: Pick<CartLine, "slug" | "option">[]) => void;
};

/** Divides evenly into rows of two, four and five. */
export const feedStep = 20;

const ShopContext = createContext<Shop | null>(null);
const storageKey = "beavance-cart";

function readCart(getProduct: (slug: string) => Product | undefined): CartLine[] {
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

const sameLine = (a: Pick<CartLine, "slug" | "option">, b: Pick<CartLine, "slug" | "option">) => a.slug === b.slug && a.option === b.option;

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const { getProduct } = useCatalogue();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [sort, setSort] = useState<Sort>("picked");
  const [feed, setFeedState] = useState<{ filter: Filter; limit: number }>({ filter: "All", limit: feedStep });
  const [place, setPlace] = useState("");
  const [preview, setPreview] = useState<Product | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  // null until the saved cart has been read, so an empty cart never overwrites it.
  const [lines, setLines] = useState<CartLine[] | null>(null);

  useEffect(() => {
    setLines(readCart(getProduct));
    // Keep the cart the same in every open tab.
    const onStorage = (event: StorageEvent) => event.key === storageKey && setLines(readCart(getProduct));
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [getProduct]);

  const change = useCallback((update: (lines: CartLine[]) => CartLine[]) => {
    setLines((current) => {
      const next = update(current ?? readCart(getProduct));
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Storage is full or blocked. The cart still works until the page closes.
      }
      return next;
    });
  }, [getProduct]);

  // The pages opened so far, oldest first, and how far down each one the shopper was.
  const pathname = usePathname();
  const trail = useRef<{ path: string; scroll: number }[]>([]);
  /** How many pages back the close button is going. */
  const leaving = useRef(0);
  // Runs before the new page's own scrolling is reported, which would overwrite the old page's place.
  useLayoutEffect(() => {
    const pages = trail.current;
    if (leaving.current > 0) {
      pages.splice(-leaving.current);
      leaving.current = 0;
      // The browser loses the place when it goes back several pages at once.
      const top = pages.at(-1)?.scroll ?? 0;
      requestAnimationFrame(() => window.scrollTo({ top, behavior: "instant" }));
    } else if (pages.at(-2)?.path === pathname) pages.pop();
    else if (pages.at(-1)?.path !== pathname) pages.push({ path: pathname, scroll: 0 });
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      const page = trail.current.at(-1);
      if (page) page.scroll = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const router = useRouter();
  const leaveItem = useCallback(() => {
    const pages = trail.current;
    const list = pages.findLastIndex(({ path }) => !path.startsWith("/product/"));
    if (list < 0) return router.push("/shop");
    leaving.current = pages.length - 1 - list;
    window.history.go(-leaving.current);
  }, [router]);

  const value = useMemo<Shop>(() => {
    const cart = lines ?? [];
    return {
      query,
      setQuery,
      filter,
      setFilter,
      sort,
      setSort,
      feedFilter: feed.filter,
      feedLimit: feed.limit,
      setFeed: (filter, limit) => setFeedState({ filter, limit }),
      leaveItem,
      place,
      setPlace,
      menuOpen,
      setMenuOpen,
      preview,
      setPreview,
      cart,
      cartCount: cart.reduce((total, line) => total + line.quantity, 0),
      cartReady: lines !== null,
      addToCart: (slug, option, quantity = 1) =>
        change((current) => {
          const added = { slug, option, quantity };
          return current.some((line) => sameLine(line, added))
            ? current.map((line) => (sameLine(line, added) ? { ...line, quantity: line.quantity + quantity, later: false } : line))
            : [...current, added];
        }),
      setQuantity: (target, quantity) =>
        change((current) =>
          quantity > 0
            ? current.map((line) => (sameLine(line, target) ? { ...line, quantity } : line))
            : current.filter((line) => !sameLine(line, target)),
        ),
      setLater: (targets, later) =>
        change((current) => current.map((line) => (targets.some((target) => sameLine(line, target)) ? { ...line, later } : line))),
      removeLines: (bought) => change((current) => current.filter((line) => !bought.some((target) => sameLine(line, target)))),
    };
  }, [query, filter, sort, feed, leaveItem, place, menuOpen, preview, lines, change]);

  return <ShopContext value={value}>{children}</ShopContext>;
}

export function useShop() {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("useShop must be used inside ShopProvider");
  return shop;
}
