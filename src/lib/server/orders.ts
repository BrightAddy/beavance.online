import { databaseKey, databaseUrl } from "@/lib/database";
import { findPayment, paymentsReady, refund } from "./paystack";

/** Proves to the database that a call comes from this server. Only its fingerprint is kept there. */
const serverKey = process.env.CHECKOUT_KEY;

export const checkoutOpen = Boolean(databaseUrl && serverKey && paymentsReady);

/** Runs a database function as the site's server. Throws its message if it refuses. */
export async function runAsServer<Result>(name: string, values: object): Promise<Result> {
  const response = await fetch(`${databaseUrl}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: databaseKey, "Content-Type": "application/json" },
    body: JSON.stringify({ server_key: serverKey, ...values }),
    cache: "no-store",
  });
  const text = await response.text();
  if (!response.ok) {
    let message = `The database answered ${response.status}`;
    try {
      message = JSON.parse(text).message ?? message;
    } catch {
      // Not from the database itself, so there is no message to read.
    }
    throw new Error(message);
  }
  return (text ? JSON.parse(text) : null) as Result;
}

/**
 * Asks Paystack whether an order was paid and records it. Safe to run any number of times.
 * Never trusts what a visitor or a message says about a payment, only Paystack's own answer.
 */
export async function checkPayment(reference: string): Promise<"none" | "trying" | "failed" | "paid"> {
  const payment = await findPayment(reference);
  if (!payment) return "none";
  if (payment.status !== "success") {
    if (payment.status === "failed") return "failed";
    return payment.status === "abandoned" ? "none" : "trying";
  }
  const status = await runAsServer<string | null>("settle_order", {
    order_reference: reference,
    // Pesewas to cedi. Another currency never matches the order's total.
    amount: payment.currency === "GHS" ? payment.amount / 100 : 0,
    is_test: payment.domain === "test",
  });
  if (status === "refund_due") {
    await refund(reference);
    await runAsServer("mark_refunded", { order_reference: reference });
  }
  return "paid";
}
