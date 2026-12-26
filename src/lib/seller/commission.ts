/**
 * The share of each sale Beavance keeps. Joining and listing are free.
 * The database records the rate each seller joined with, so change its default there too.
 */
export const commissionPercent = 8;

/** What the seller gets for one sale, before any delivery. */
export function sellerShare(price: number, percent = commissionPercent) {
  return Math.round(price * (100 - percent)) / 100;
}
