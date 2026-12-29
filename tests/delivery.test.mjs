// Checks packing, rider links and delivery codes against a database running on this computer.
// Run with: npm run db:start && npm run db:reset && npm run test:db
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { before, test } from "node:test";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const key = process.env.SUPABASE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";
const serverKey = "test-delivery-key";

const connect = () => createClient(url, key, { auth: { persistSession: false } });
const sql = (text) => execFileSync("psql", ["postgresql://postgres:postgres@127.0.0.1:54322/postgres", "-Atqc", text], { encoding: "utf8" }).trim();
const visitor = connect();
let seller, other, item, photo;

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

async function join(phone, name, slug) {
  const person = connect();
  await must(person.auth.signInWithOtp({ phone }));
  const { user } = await must(person.auth.verifyOtp({ phone, token: "123456", type: "sms" }));
  await must(person.rpc("set_pin", { new_pin: "482915" }));
  await must(
    person.rpc("open_shop", {
      seller_name: "Test Seller", shop_name: name, shop_slug: slug, shop_category: "Fashion", shop_area: "Osu",
      shop_city: "Accra", shop_tiktok: null, shop_instagram: null, shop_facebook: null, shop_about: "",
    }),
  );
  return { person, user };
}

let buyers = 0;
/** A new order, paid unless told otherwise. */
async function order(paid = true) {
  const made = await must(
    visitor.rpc("start_order", {
      server_key: serverKey,
      buyer: { name: "Esi Owusu", phone: `23354${String(++buyers).padStart(7, "0")}`, email: "", address: "Near the Osu post office" },
      lines: [{ item, option: "", quantity: 1 }], areas: { "delivery-shop": "Osu" }, expected: 120, replaces: null, visitor_id: `rider-${buyers}`, is_test: true,
    }),
  );
  if (paid) await must(visitor.rpc("settle_order", { server_key: serverKey, order_reference: made.reference, amount: 120, is_test: true }));
  const part = sql(`select id from public.order_shops where order_id = (select id from public.orders where token = '${made.token}')`);
  return { ...made, part };
}

async function sent() {
  const made = await order();
  await must(seller.rpc("send_order", { target: made.part, photo }));
  return { ...made, rider: await link(made.part), code: (await read(made.token)).code };
}
const read = async (token) => (await must(visitor.rpc("read_order", { order_token: token }))).shops[0];
const mine = async (part) => (await must(seller.rpc("seller_orders"))).find(({ id }) => id === part);
const link = async (part) => (await mine(part)).rider_token;
const wrong = (code) => (code === "0000" ? "1111" : "0000");

before(async () => {
  sql(`delete from auth.users where phone in ('233200000003', '233200000002');
    insert into private.checkout_key values (encode(sha256('${serverKey}'), 'hex')) on conflict do nothing`);
  const joined = await join("233200000003", "Delivery Shop", "delivery-shop");
  seller = joined.person;
  other = (await join("233200000002", "Other Shop", "other-shop")).person;
  item = await must(
    seller.rpc("save_item", {
      target: null, item_name: "Dress", item_category: "Fashion", item_price: 100, item_description: "",
      item_photos: [`${joined.user.id}/one`], item_option_label: null, stock: [{ option: "", quantity: 100 }],
    }),
  );
  await must(seller.rpc("save_delivery", { areas: [{ area: "Osu", fee: 20 }] }));
  sql("update public.shops set status = 'approved' where slug = 'delivery-shop'");
  photo = `${joined.user.id}/package.jpg`;
  await must(seller.storage.from("proof").upload(photo, new Blob(["x"], { type: "image/jpeg" }), { contentType: "image/jpeg", upsert: false }));
});

test("a seller sees only their own paid orders, and never the code or the shopper's link", async () => {
  const unpaid = await order(false);
  const paid = await order();
  assert.equal(await mine(unpaid.part), undefined);
  const seen = await mine(paid.part);
  assert.equal(seen.buyer, "Esi Owusu");
  assert.equal(seen.commission, 8);
  assert.equal(seen.rider_token, null);
  const text = JSON.stringify(await must(seller.rpc("seller_orders")));
  assert.equal(text.includes(paid.token) || text.includes('"code"'), false);
  assert.deepEqual(await must(other.rpc("seller_orders")), []);
  await refused(visitor.rpc("seller_orders"), /permission denied/);
  for (const [name, values] of [
    ["send_order", { photo }], ["replace_rider_link", {}], ["seller_deliver", { typed: "1234" }], ["report_refused", {}],
    ["report_no_code", { photo, rider: "Kojo", phone: "233241234567" }],
  ]) {
    await refused(other.rpc(name, { target: paid.part, ...values }), /no_order/);
    await refused(visitor.rpc(name, { target: paid.part, ...values }), /permission denied/);
  }
  await refused(seller.rpc("send_order", { target: unpaid.part, photo }), /no_order/);
});

test("package photos are needed, and private", async () => {
  const { part } = await order();
  await refused(seller.rpc("send_order", { target: part, photo: "nobody/none.jpg" }), /no_photo/);
  await refused(seller.rpc("send_order", { target: part, photo: null }), /no_photo/);
  await refused(other.storage.from("proof").download(photo), /./);
  await refused(visitor.storage.from("proof").download(photo), /./);
  assert.equal((await fetch(`${url}/storage/v1/object/public/proof/${photo}`)).ok, false);
});

test("the shopper gets the code when the package leaves, and the rider's link never shows it", async () => {
  const made = await order();
  const before = await read(made.token);
  assert.deepEqual([before.stage, before.code], ["packing", null]);
  const early = sql(`select rider_token from public.order_shops where id = '${made.part}'`);
  assert.equal(await must(visitor.rpc("rider_order", { link: early })), null);
  await refused(visitor.rpc("rider_deliver", { link: early, typed: "1234" }), /not_on_the_way/);

  await must(seller.rpc("send_order", { target: made.part, photo }));
  await refused(seller.rpc("send_order", { target: made.part, photo }), /already_sent/);
  const { code } = await read(made.token);
  assert.match(code, /^\d{4}$/);
  const rider = await link(made.part);
  const seen = await must(visitor.rpc("rider_order", { link: rider }));
  assert.equal(seen.address, "Near the Osu post office");
  assert.equal("code" in seen, false);

  assert.deepEqual(await must(visitor.rpc("rider_deliver", { link: rider, typed: wrong(code) })), { result: "wrong", left: 4 });
  assert.deepEqual(await must(visitor.rpc("rider_deliver", { link: rider, typed: code })), { result: "delivered" });
  assert.deepEqual(await must(visitor.rpc("rider_deliver", { link: rider, typed: code })), { result: "delivered" });
  assert.deepEqual(await must(visitor.rpc("rider_order", { link: rider })), { stage: "delivered" });
  const after = await read(made.token);
  assert.deepEqual([after.stage, after.code], ["delivered", null]);
  const [listed] = await must(visitor.rpc("my_orders", { tokens: [made.token] }));
  assert.deepEqual(listed.shops, [{ name: "Delivery Shop", stage: "delivered" }]);
});

test("five wrong codes lock it, even all at once, and only the shopper can make a new one", async () => {
  const made = await sent();
  const tries = await Promise.all(Array.from({ length: 12 }, () => must(visitor.rpc("rider_deliver", { link: made.rider, typed: wrong(made.code) }))));
  assert.equal(tries.filter(({ result }) => result === "wrong").length, 4);
  assert.equal((await must(visitor.rpc("rider_deliver", { link: made.rider, typed: made.code }))).result, "locked");
  assert.equal((await must(seller.rpc("seller_deliver", { target: made.part, typed: made.code }))).result, "locked");
  assert.deepEqual([(await read(made.token)).code, (await read(made.token)).locked], [null, true]);
  await must(seller.rpc("new_delivery_code", { order_token: crypto.randomUUID(), target: made.part }));
  assert.equal((await read(made.token)).locked, true);
  await must(visitor.rpc("new_delivery_code", { order_token: made.token, target: made.part }));
  const { code, locked } = await read(made.token);
  assert.equal(locked, false);
  await must(visitor.rpc("new_delivery_code", { order_token: made.token, target: made.part }));
  assert.equal((await read(made.token)).code, code, "a code that works is not replaced");
  assert.equal((await must(seller.rpc("seller_deliver", { target: made.part, typed: code }))).result, "delivered");
});

test("a replaced rider link stops working", async () => {
  const made = await sent();
  await must(seller.rpc("replace_rider_link", { target: made.part }));
  assert.equal(await must(visitor.rpc("rider_order", { link: made.rider })), null);
  await refused(visitor.rpc("rider_deliver", { link: made.rider, typed: made.code }), /no_order/);
  assert.notEqual(await link(made.part), made.rider);
});

test("no code: a report needs a photo and the rider, a refusal ends the delivery", async () => {
  const given = await sent();
  const report = { target: given.part, photo, rider: "Kojo Mensah", phone: "233241234567" };
  await refused(seller.rpc("report_no_code", { ...report, photo: "x" }), /no_photo/);
  await refused(seller.rpc("report_no_code", { ...report, rider: null }), /no_rider/);
  await refused(seller.rpc("report_no_code", { ...report, phone: "12" }), /check constraint/);
  await must(seller.rpc("report_no_code", report));
  assert.equal((await read(given.token)).stage, "no_code");

  const back = await sent();
  await must(seller.rpc("report_refused", { target: back.part }));
  assert.equal((await read(back.token)).stage, "refused");
  await refused(visitor.rpc("rider_deliver", { link: back.rider, typed: back.code }), /not_on_the_way/);
  await refused(seller.rpc("report_refused", { target: given.part }), /not_on_the_way/);
});
