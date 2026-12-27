import { checkoutOpen, checkPayment } from "@/lib/server/orders";

/**
 * Paystack calls this when a payment goes through, even if the shopper closed the page.
 * The message is only a nudge: checkPayment asks Paystack itself, so a made-up one changes nothing.
 */
export async function POST(request: Request) {
  if (!checkoutOpen) return new Response(null, { status: 503 });
  const message = await request.json().catch(() => null);
  const reference = message?.data?.reference;
  if (message?.event === "charge.success" && typeof reference === "string" && /^BV-[0-9A-F]{16}$/.test(reference)) {
    try {
      await checkPayment(reference);
    } catch (error) {
      console.error(error);
      // Paystack sends the message again later.
      return new Response(null, { status: 500 });
    }
  }
  return new Response(null, { status: 200 });
}
