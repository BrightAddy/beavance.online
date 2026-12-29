import { createHash } from "node:crypto";
import { ghanaPhone } from "@/lib/phone";
import { checkoutOpen, runAsServer } from "@/lib/server/orders";
import { openPayment } from "@/lib/server/paystack";

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const problem = (message: string, status = 400) => Response.json({ error: message }, { status });

/** What the database refuses, in words for the shopper. */
function explain(message: string) {
  const name = message.split(": ").slice(1).join(": ");
  if (message.startsWith("sold_out")) return `${name} has just sold out, or someone is paying for it now. Take it out of your cart to go on.`;
  if (message.startsWith("no_area")) return `Pick your area again. If that does not help, ${name} has not said where it sends from, so you cannot buy from it yet.`;
  if (message.startsWith("price_changed")) return "A price or delivery fee has just changed. Check the new total, then pay.";
  if (message.startsWith("item_gone")) return "Something in your cart is no longer on sale. Go back to your cart to check it.";
  if (message.startsWith("too_many_holds")) return "You have several unfinished payments. Finish one, or wait 10 minutes.";
  if (message.startsWith("blocked")) return "Orders from this phone number are paused. Contact Beavance.";
  if (/check constraint|invalid input/.test(message)) return "Check your details and try again.";
  return null;
}

/** Sets the items aside for 10 minutes and sends the shopper to Paystack. */
export async function POST(request: Request) {
  if (!checkoutOpen) return problem("Checkout is not open yet.", 503);

  // Browsers say which site a form came from. Only our own pages may start an order.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return problem("Start again from your cart.", 403);

  const typed = await request.json().catch(() => null);
  if (!typed || typeof typed !== "object" || !Array.isArray(typed.lines)) return problem("Start again from your cart.");
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const buyer = { name: text(typed.name), phone: ghanaPhone(text(typed.phone)), email: text(typed.email), address: text(typed.address) };
  if (!buyer.phone) return problem("Check your phone number. It must be a Ghana number.");
  if (buyer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyer.email)) return problem("Check your email address, or leave it empty.");

  // The order itself keeps no address of the visitor, only a scrambled one.
  const address = request.headers.get("x-nf-client-connection-ip") ?? "unknown";
  const visitor = createHash("sha256").update(`${process.env.CHECKOUT_KEY}${address}`).digest("hex").slice(0, 32);

  let order: { token: string; reference: string; total: number };
  try {
    order = await runAsServer("start_order", {
      buyer,
      lines: typed.lines,
      to_place: text(typed.place),
      expected: typed.expected,
      replaces: uuid.test(text(typed.replaces)) ? typed.replaces : null,
      visitor_id: visitor,
      is_test: true,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const words = explain(message);
    if (words) return problem(words, 409);
    console.error("start_order", message);
    return problem("That did not work. Try again.", 500);
  }

  try {
    const url = await openPayment({
      reference: order.reference,
      total: order.total,
      // Paystack insists on an email. Shoppers without one get an address that goes nowhere.
      email: buyer.email || `${order.reference.toLowerCase()}@orders.beavance.online`,
      returnUrl: `${origin}/order/${order.token}`,
    });
    await runAsServer("set_pay_url", { order_reference: order.reference, url });
    return Response.json({ token: order.token, url });
  } catch (error) {
    console.error(error);
    await runAsServer("cancel_order", { server_key: undefined, order_token: order.token }).catch(() => {});
    return problem("The payment page did not open. You have not been charged. Try again.", 502);
  }
}
