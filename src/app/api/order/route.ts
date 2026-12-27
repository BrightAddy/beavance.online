import type { Order, OrderAnswer } from "@/lib/order";
import { checkoutOpen, checkPayment, runAsServer } from "@/lib/server/orders";

const readToken = (request: Request) => {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(token) ? token : null;
};
const missing = () => Response.json({ error: "This order was not found." }, { status: 404 });
// read_order and cancel_order are open to anyone with the order's token, so they take no server key.
const readOrder = (token: string) => runAsServer<Order | null>("read_order", { server_key: undefined, order_token: token });

/** The order, after checking with Paystack if it is still unpaid. */
export async function GET(request: Request) {
  const token = readToken(request);
  if (!token || !checkoutOpen) return missing();
  const found = await runAsServer<{ reference: string; status: Order["status"]; started: boolean } | null>("find_order", { order_token: token });
  if (!found) return missing();

  let payment: OrderAnswer["payment"] = "paid";
  if (["held", "expired", "refund_due"].includes(found.status)) {
    try {
      payment = found.started ? await checkPayment(found.reference) : "none";
    } catch (error) {
      console.error(error);
      payment = "unknown";
    }
  }
  const order = await readOrder(token);
  return order ? Response.json({ order, payment } satisfies OrderAnswer, { headers: { "Cache-Control": "no-store" } }) : missing();
}

/** The shopper gives up the order, so its items go back on sale. */
export async function DELETE(request: Request) {
  const token = readToken(request);
  if (!token || !checkoutOpen) return missing();
  await runAsServer("cancel_order", { server_key: undefined, order_token: token });
  return new Response(null, { status: 204 });
}
