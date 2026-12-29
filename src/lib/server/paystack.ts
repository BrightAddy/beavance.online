const secret = process.env.PAYSTACK_SECRET_KEY ?? "";
/** Only changed when testing against a stand-in. */
const api = process.env.PAYSTACK_URL ?? "https://api.paystack.co";

/** Test keys only. Taking real money needs the owner's go-ahead and seller payouts, so a live key does not open checkout. */
export const paymentsReady = secret.startsWith("sk_test_");

type Payment = { status: string; amount: number; currency: string; domain: string };

async function ask<Data>(path: string, body?: object): Promise<{ ok: boolean; status: number; message: string; data?: Data }> {
  const response = await fetch(api + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const answer = await response.json().catch(() => ({}));
  return { ok: response.ok && answer.status === true, status: response.status, message: String(answer.message ?? response.status), data: answer.data };
}

/** Opens a payment and gives back the page where the shopper pays. */
export async function openPayment(order: { reference: string; total: number; email: string; returnUrl: string }) {
  const { ok, message, data } = await ask<{ authorization_url: string }>("/transaction/initialize", {
    reference: order.reference,
    amount: Math.round(order.total * 100),
    currency: "GHS",
    email: order.email,
    channels: ["mobile_money", "card"],
    callback_url: order.returnUrl,
    metadata: { cancel_action: order.returnUrl },
  });
  if (!ok || !data) throw new Error(`Paystack did not open the payment: ${message}`);
  return data.authorization_url;
}

/** The payment as Paystack has it, or null if it does not know the reference. */
export async function findPayment(reference: string) {
  const { ok, status, message, data } = await ask<Payment>(`/transaction/verify/${encodeURIComponent(reference)}`);
  if (ok && data) return data;
  if (status === 400 || status === 404) return null;
  throw new Error(`Paystack did not answer about the payment: ${message}`);
}

/** Sends all the money back. Asking twice for the same payment is fine: Paystack refuses the second. */
export async function refundAll(reference: string) {
  const { ok, message } = await ask("/refund", { transaction: reference });
  if (!ok && !/already|fully|reversed/i.test(message)) throw new Error(`Paystack did not refund the payment: ${message}`);
}

/** Sends part of a payment back. Gives the reason if Paystack refuses, and throws if there is no telling whether it went through. */
export async function refundPart(reference: string, amount: number): Promise<string | null> {
  const { ok, status, message } = await ask("/refund", { transaction: reference, amount: Math.round(amount * 100) });
  if (!ok && status >= 500) throw new Error(`Paystack did not answer about the refund: ${message}`);
  return ok ? null : message;
}
