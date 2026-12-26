import type { MouseEvent } from "react";

/**
 * Lets go of a link after a mouse or touch click. Bars that stay on screen between pages would
 * otherwise keep the clicked link focused, and the next key press draws the keyboard outline on it.
 * Keyboard clicks have a detail of 0 and keep their focus.
 */
export function releaseAfterClick(event: MouseEvent) {
  if (event.detail > 0) (event.target as Element).closest<HTMLElement>("a")?.blur();
}
