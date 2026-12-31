// Checks holding, paying and cancelling against a database running on this computer.
// Run with: npm run db:start && npm run db:reset && npm run test:db
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { after, before, test } from "node:test";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const key = process.env.SUPABASE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";
const database = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const serverKey = "test-checkout-key";

const connect = () => createClient(url, key, { auth: { persistSession: false } });
const sql = (text) => execFileSync("psql", [database, "-Atqc", text], { encoding: "utf8" }).trim();
const visitor = connect();
let seller, dress, scarf;

async function must(call) {
  const { data, error } = await call;
  assert.ifError(error);
  return data;
}

async function refused(call, pattern) {
  const { error } = await call;
  assert.ok(error, "should have been refused");
  assert.match(error.message, pattern);
}

let buyers = 0;
/** Starts an order as the site's server does. Each is a new shopper unless told otherwise. */
const start = (lines, over = {}) =>
  visitor.rpc("start_order", {
    server_key: serverKey,
    buyer: { name: "Esi Owusu", phone: `23324${String(++buyers).padStart(7, "0")}`, email: "", address: "Near the Osu post office" },
    lines,
    to_place: "adum-kumasi",
    expected: 120,
    replaces: null,
    visitor_id: `visitor-${buyers}`,
    is_test: true,
    ...over,
  });
const settle = (reference, amount = 120, over = {}) =>
  visitor.rpc("settle_order", { server_key: serverKey, order_reference: reference, amount, is_test: true, ...over });
const left = (item, option = "") => Number(sql(`select quantity from public.item_stock where item_id = '${item}' and option = '${option}'`));
const setLeft = (item, quantity) => sql(`update public.item_stock set quantity = ${quantity} where item_id = '${item}'`);
const read = (token) => must(visitor.rpc("read_order", { order_token: token }));
const expire = (token) => sql(`update public.orders set held_until = now() - interval '1 second' where token = '${token}'; select private.release_expired()`);
const one = () => [{ item: dress, option: "", quantity: 1 }];

before(async () => {
  sql(`delete from auth.users where phone = '233200000003'; delete from public.orders;
    insert into private.checkout_key values (encode(sha256('${serverKey}'), 'hex')) on conflict do nothing`);
  seller = connect();
  await must(seller.auth.signInWithOtp({ phone: "233200000003" }));
  const { user } = await must(seller.auth.verifyOtp({ phone: "233200000003", token: "123456", type: "sms" }));
  await must(seller.rpc("set_pin", { new_pin: "482915" }));
  await must(
    seller.rpc("open_shop", {
      seller_name: "Yaw Boateng", shop_name: "Checkout Shop", shop_slug: "checkout-shop", shop_category: "Fashion", shop_place: "osu-accra",
      shop_tiktok: null, shop_instagram: null, shop_facebook: null, shop_about: "",
    }),
  );
  const item = (name, price) =>
    must(
      seller.rpc("save_item", {
        target: null, item_name: name, item_category: "Fashion", item_price: price, item_description: "",
        item_photos: [`${user.id}/one`], item_option_label: null, stock: [{ option: "", quantity: 1 }],
      }),
    );
  [dress, scarf] = [await item("Dress", 100), await item("Scarf", 30.5)];
  sql("update public.shops set status = 'approved' where slug = 'checkout-shop'");
});

const feeTo = async (place) => (await must(visitor.rpc("delivery_fees", { to_place: place, shop_slugs: ["checkout-shop"] })))["checkout-shop"];

after(() => sql("update public.delivery_rate set most = 80, lowest = 60"));

test("fees come from the distance, and only the seller or the admin changes them", async () => {
  // From Osu: next door, across Accra, and another region. The usual rate is 20, 1.5 per km and 80 to other regions.
  const [home, near, far] = [await feeTo("osu-accra"), await feeTo("circle-accra"), await feeTo("tamale-northern")];
  assert.equal(home, 20);
  assert.ok(near > 20 && near < 35, `Osu to Circle was ${near}`);
  assert.equal(far, 80);
  assert.equal(await feeTo("nowhere"), undefined);

  const rate = (start, km, most) => ({ new_start: start, new_per_km: km, new_most: most });
  await refused(visitor.rpc("save_delivery_rate", rate(1, 1, 1)), /permission denied/);
  await refused(seller.rpc("save_usual_rate", { ...rate(1, 1, 60), new_lowest: 60, new_highest: 120 }), /not_admin/);
  await refused(seller.rpc("save_delivery_rate", rate(-1, 1, 60)), /check constraint/);
  await refused(seller.rpc("save_delivery_rate", rate(1, null, 60)), /nearby_rate/);
  for (const price of [59, 121]) await refused(seller.rpc("save_delivery_rate", rate(null, null, price)), /out_of_range/);
  // Their own price for other regions, with nearby fees left as they are.
  await must(seller.rpc("save_delivery_rate", rate(null, null, 100)));
  assert.deepEqual([await feeTo("tamale-northern"), await feeTo("osu-accra")], [100, 20]);
  sql("update public.delivery_rate set highest = 90");
  assert.equal(await feeTo("tamale-northern"), 90);
  sql("update public.delivery_rate set highest = 120");
  await must(seller.rpc("save_delivery_rate", rate(0, 0, 60)));
  assert.equal(await feeTo("tamale-northern"), 0);

  // Back to the usual rate, which follows the admin's changes.
  await must(seller.rpc("save_delivery_rate", rate(null, null, null)));
  sql("update public.delivery_rate set lowest = 20, most = 20");
  assert.equal(await feeTo("tamale-northern"), 20);
});

test("a shop with no place cannot be bought from", async () => {
  sql("update public.shops set place = null where slug = 'checkout-shop'");
  assert.equal(await feeTo("osu-accra"), undefined);
  await refused(start(one()), /no_area: Checkout Shop/);
  sql("update public.shops set place = 'osu-accra' where slug = 'checkout-shop'");
  await refused(start(one(), { to_place: "nowhere" }), /no_area/);
});

test("places are found from a few letters, even spelled wrong", async () => {
  const find = async (typed) => (await must(visitor.rpc("find_places", { typed }))).map(({ label }) => label);
  assert.equal((await find("osu"))[0], "Osu, Accra");
  assert.equal((await find("Kumasi"))[0], "Kumasi, Ashanti");
  assert.equal((await find("east leg"))[0], "East Legon, Accra");
  assert.ok((await find("dansomen")).includes("Dansoman, Accra"));
  assert.deepEqual(await find("%"), []);
  assert.ok((await find("a_")).length <= 8);
});

test("nobody but the server can make or settle orders, or read the tables", async () => {
  await refused(start(one(), { server_key: "guess" }), /not_server/);
  await refused(start(one(), { server_key: null }), /not_server/);
  await refused(settle("BV-1", 120, { server_key: "guess" }), /not_server/);
  for (const table of ["orders", "order_shops", "order_items"]) {
    await refused(visitor.from(table).select(), /permission denied/);
    await refused(seller.from(table).select(), /permission denied/);
  }
  assert.equal(await read(crypto.randomUUID()), null);
});

test("an order holds its items, and paying keeps them", async () => {
  const order = await must(start(one()));
  assert.equal(order.total, 120);
  assert.equal(left(dress), 0);
  await refused(start(one()), /sold_out: Dress/);
  assert.equal(await must(settle(order.reference)), "paid");
  assert.equal(await must(settle(order.reference)), "paid");
  await must(visitor.rpc("cancel_order", { order_token: order.token }));
  expire(order.token);
  const seen = await read(order.token);
  assert.equal(seen.status, "paid");
  assert.equal(seen.shops[0].items[0].name, "Dress");
  assert.equal(left(dress), 0);
  assert.equal(Number(sql(`select commission from public.order_shops join public.orders on orders.id = order_id where token = '${order.token}'`)), 8);
});

test("twenty shoppers at once: one gets the last one", async () => {
  setLeft(dress, 1);
  const tries = await Promise.all(Array.from({ length: 20 }, () => start(one())));
  assert.equal(tries.filter(({ error }) => !error).length, 1);
  assert.ok(tries.every(({ error }) => !error || /sold_out/.test(error.message)));
  assert.equal(left(dress), 0);
});

test("shoppers buying the same two items in opposite order never lock up", async () => {
  setLeft(dress, 40);
  setLeft(scarf, 40);
  const lines = [...one(), { item: scarf, option: "", quantity: 1 }];
  const tries = await Promise.all(Array.from({ length: 20 }, (_, index) => start(index % 2 ? lines : lines.toReversed(), { expected: 150.5 })));
  assert.deepEqual(tries.map(({ error }) => error?.message).filter(Boolean), []);
  assert.equal(left(dress), 20);
  assert.equal(left(scarf), 20);
});

test("an unpaid order gives its items back once", async () => {
  setLeft(dress, 1);
  const order = await must(start(one()));
  expire(order.token);
  expire(order.token);
  await must(visitor.rpc("cancel_order", { order_token: order.token }));
  assert.equal((await read(order.token)).status, "expired");
  assert.equal(left(dress), 1);
});

test("paying late still works if the item is there, and is refunded if not", async () => {
  setLeft(dress, 1);
  const late = await must(start(one()));
  expire(late.token);
  assert.equal(await must(settle(late.reference)), "paid");
  assert.equal(left(dress), 0);

  setLeft(dress, 1);
  const beaten = await must(start(one()));
  expire(beaten.token);
  await must(start(one()));
  assert.equal(await must(settle(beaten.reference)), "refund_due");
  assert.equal(left(dress), 0);
  await must(visitor.rpc("mark_refunded", { server_key: serverKey, order_reference: beaten.reference }));
  assert.equal(await must(settle(beaten.reference)), "refunded");
});

test("a cancelled or replaced order is refunded if it is paid anyway", async () => {
  setLeft(dress, 1);
  const first = await must(start(one()));
  const second = await must(start(one(), { replaces: first.token }));
  assert.equal(left(dress), 0);
  assert.equal(await must(settle(first.reference)), "refund_due");
  assert.equal(await must(settle(second.reference)), "paid");
});

test("the wrong amount or the wrong kind of money is never a sale", async () => {
  setLeft(dress, 1);
  const order = await must(start(one()));
  await refused(settle(order.reference, 120, { is_test: false }), /wrong_mode/);
  assert.equal(await must(settle(order.reference, 1)), "refund_due");
  assert.equal(left(dress), 1);
});

test("changed prices, missing items and bad carts are refused, and hold nothing", async () => {
  setLeft(dress, 5);
  await refused(start(one(), { expected: 119 }), /price_changed/);
  await refused(start([{ item: crypto.randomUUID(), option: "", quantity: 1 }]), /item_gone/);
  await refused(start([{ item: dress, option: "XL", quantity: 1 }]), /sold_out/);
  await refused(start([{ item: dress, option: "", quantity: -1 }], { expected: -80 }), /check constraint/);
  await refused(start([{ item: dress, option: "", quantity: 6 }], { expected: 620 }), /sold_out/);
  await refused(start([]), /bad_cart/);
  await must(seller.rpc("set_item_hidden", { target: dress, hide: true }));
  await refused(start(one()), /item_gone/);
  await must(seller.rpc("set_item_hidden", { target: dress, hide: false }));
  assert.equal(left(dress), 5);
});

test("one person cannot hold everything", async () => {
  setLeft(dress, 50);
  const buyer = { name: "Esi Owusu", phone: "233549999999", email: "", address: "Near the Osu post office" };
  for (let turn = 0; turn < 3; turn++) await must(start(one(), { buyer }));
  await refused(start(one(), { buyer }), /too_many_holds/);
});

test("shoppers find their orders by private link, or by signing in with their number", async () => {
  sql(`update public.orders set buyer_phone = '233240000000'; update public.item_stock set quantity = 9`);
  const mine = await must(start(one(), { buyer: { name: "Yaw Boateng", phone: "233200000003", email: "", address: "Near the Osu post office" } }));
  const other = await must(start(one()));
  const list = async (person, tokens) => (await must(person.rpc("my_orders", { tokens }))).map(({ token }) => token);
  assert.deepEqual(await list(visitor, []), []);
  assert.deepEqual(await list(visitor, null), []);
  assert.deepEqual(await list(visitor, [other.token, crypto.randomUUID()]), [other.token]);
  // The seller has given their PIN. The same person with only a code has to give a password.
  assert.deepEqual(await list(seller, []), [mine.token]);
  const person = connect();
  sql("update auth.users set confirmation_sent_at = null, recovery_sent_at = null where phone = '233200000003'");
  await must(person.auth.signInWithOtp({ phone: "233200000003" }));
  await must(person.auth.verifyOtp({ phone: "233200000003", token: "123456", type: "sms" }));
  assert.deepEqual(await list(person, []), []);
  await must(person.rpc("set_password", { new_password: "kente cloth 7" }));
  assert.deepEqual(await list(person, []), [mine.token]);
  await must(person.rpc("log_out"));
  assert.deepEqual(await list(person, []), []);
  assert.deepEqual(await list(seller, [other.token]), [other.token, mine.token]);
  const [seen] = await must(visitor.rpc("my_orders", { tokens: [mine.token] }));
  assert.deepEqual(seen.shops, [{ name: "Checkout Shop", stage: "packing" }]);
  assert.equal(seen.items[0].name, "Dress");
  assert.equal("name" in seen || "address" in seen, false);
  await refused(visitor.rpc("my_orders", { tokens: Array.from({ length: 51 }, () => crypto.randomUUID()) }), /too_many_orders/);
});
