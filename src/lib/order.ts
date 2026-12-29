/** How far one store's part of an order has come. The database sets these. */
export type Stage = "packing" | "sent" | "delivered" | "no_code" | "refused" | "cancelled";

export const problems = {
  not_arrived: "It never came",
  faulty: "It is damaged or faulty",
  wrong_item: "It is not what I ordered",
};
export type ProblemKind = keyof typeof problems;
export type Decision = "refund_all" | "refund_items" | "no_refund";

/** What happened when someone typed a delivery code. */
export type CodeAnswer = { result: "delivered" | "locked" } | { result: "wrong"; left: number };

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
    id: string;
    name: string;
    area: string;
    delivery_fee: number;
    stage: Stage;
    /** Too many wrong codes were typed, so the shopper has to make a new one. */
    locked: boolean;
    /** Only while the package is on its way. */
    code: string | null;
    can_report: boolean;
    reported: boolean;
    decision: Decision | null;
    /** What Beavance wrote about the decision. */
    note: string | null;
    refunded: number;
    items: { id: string | null; name: string; photo: string; option: string; price: number; quantity: number }[];
  }[];
};

/** How the payment stands with Paystack while the order is not paid yet. */
export type OrderAnswer = { order: Order; payment: "none" | "trying" | "failed" | "paid" | "unknown" };

/** One line of the shopper's list of orders. */
export type OrderSummary = Pick<Order, "reference" | "status" | "cancelled" | "total"> & {
  token: string;
  created_at: string;
  shops: { name: string; stage: Stage }[];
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

/** Asks the server to send refunds that have just been decided. If this fails, the next call sends them. */
export const nudgeRefunds = () => fetch("/api/refunds", { method: "POST" }).catch(() => null);
