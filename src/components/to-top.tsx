"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icons";

/** Appears a couple of screens down a long page. */
export function ToTop() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > window.innerHeight * 2);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!shown) return null;
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0 })}
      className="to-top fixed bottom-20 right-3 z-20 grid size-13 cursor-pointer place-items-center content-center rounded-lg border border-line bg-white text-xs font-medium hover:border-ink lg:bottom-5"
    >
      <Icon name="up" className="size-5" />
      Top
    </button>
  );
}
