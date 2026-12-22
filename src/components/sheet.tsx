"use client";

import { useEffect, useRef } from "react";
import { Icon } from "./icons";

type Props = {
  open: boolean;
  onClose: () => void;
  label: string;
  /** Where the panel sits: "left" and "right" are full height, "preview" rises from the bottom on phones. */
  side: "left" | "right" | "preview";
  children: React.ReactNode;
};

/** A panel over the page. The browser's own dialog handles focus, Escape and the back gesture. */
export function Sheet({ open, onClose, label, side, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={`sheet sheet-${side}`}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      {open && (
        <div className="relative flex h-full flex-col">
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="absolute right-3 top-3 z-10 grid size-11 cursor-pointer place-items-center rounded-full bg-white text-ink"
          >
            <Icon name="close" />
          </button>
          {children}
        </div>
      )}
    </dialog>
  );
}
