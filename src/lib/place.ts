import { runPublic } from "./database";

/** A town or an area of one, from the database's list. */
export type Place = { id: string; label: string };

/** What delivery costs: a start, an amount for each km, and never more than the most. */
export type DeliveryRate = { start: number; per_km: number; most: number };

export const findPlaces = (typed: string) => runPublic<Place[]>("find_places", { typed });

const storageKey = "beavance-place";

/** Where this browser's shopper had their last order sent. */
export function savedPlace(): Place | null {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    return typeof saved?.id === "string" && typeof saved.label === "string" ? { id: saved.id, label: saved.label } : null;
  } catch {
    return null;
  }
}

export function savePlace(place: Place) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(place));
  } catch {
    // Storage is blocked. They pick it again next time.
  }
}
