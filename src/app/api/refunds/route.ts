import { checkoutOpen, sendRefunds } from "@/lib/server/orders";

/** A nudge to send refunds that are already decided in the database. It takes no instructions, so anyone may call it. */
export async function POST() {
  if (!checkoutOpen) return new Response(null, { status: 503 });
  try {
    await sendRefunds();
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error(error);
    return new Response(null, { status: 500 });
  }
}
