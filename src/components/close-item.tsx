"use client";

import { closeButton } from "./close-button";
import { Icon } from "./icons";
import { useShop } from "./shop-context";

/** Leaves an item's page for the list the shopper came from. */
export function CloseItem({ className = "" }: { className?: string }) {
  const { leaveItem } = useShop();

  return (
    <button type="button" aria-label="Close" onClick={leaveItem} className={`${closeButton} ${className}`}>
      <Icon name="close" />
    </button>
  );
}
