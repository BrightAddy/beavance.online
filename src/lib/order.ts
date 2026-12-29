/** An order as the shopper sees it. */
export type Order = {
  reference: string;
  status: "held" | "paid" | "expired" | "refund_due" | "refunded";
  cancelled: boolean;
  test: boolean;
  name: string;
  address: string;
  items_total: number;
  delivery_total: number;
  total: number;
  seconds_left: number;
  pay_url: string | null;
  shops: {
    name: string;
    area: string;
    delivery_fee: number;
    items: { id: string | null; name: string; photo: string; option: string; price: number; quantity: number }[];
  }[];
};

/** How the payment stands with Paystack while the order is not paid yet. */
export type OrderAnswer = { order: Order; payment: "none" | "trying" | "failed" | "paid" | "unknown" };

/** One line of the shopper's list of orders. */
export type OrderSummary = Pick<Order, "reference" | "status" | "cancelled" | "total"> & {
  token: string;
  created_at: string;
  shops: string[];
  items: { name: string; photo: string; quantity: number }[];
};

const storageKey = "beavance-unpaid-order";
const listKey = "beavance-orders";

/** The private links of the orders made or opened in this browser, newest first. */
export function savedOrders(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(listKey) ?? "[]");
    return Array.isArray(saved) ? saved.filter((token) => typeof token === "string") : [];
  } catch {
    return [];
  }
}

export function saveOrder(token: string) {
  try {
    const others = savedOrders().filter((saved) => saved !== token);
    localStorage.setItem(listKey, JSON.stringify([token, ...others].slice(0, 50)));
  } catch {
    // Storage is blocked. The shopper can still sign in to find the order.
  }
}

/** The order this browser has started but not finished paying for, so its hold can be ended or resumed. */
export function unpaidOrder() {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

export function rememberUnpaidOrder(token: string | null) {
  try {
    if (token) localStorage.setItem(storageKey, token);
    else localStorage.removeItem(storageKey);
  } catch {
    // Storage is blocked. The hold simply runs out by itself.
  }
}
