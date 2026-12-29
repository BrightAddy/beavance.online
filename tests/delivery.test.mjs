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

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString("base64");
const report = (made, what = "faulty", photos = [jpeg], details = "It is torn") =>
  visitor.rpc("report_problem", { order_token: made.token, target: made.part, what, details, photos });
const refunds = (part) => sql(`select coalesce(string_agg(amount || ' ' || status, ', ' order by created_at), '') from public.refunds where order_shop_id = '${part}'`);
const claim = () => visitor.rpc("claim_refunds", { server_key: serverKey });
let admin;

async function delivered() {
  const made = await sent();
  assert.equal((await must(visitor.rpc("rider_deliver", { link: made.rider, typed: made.code }))).result, "delivered");
  return made;
}

test("a problem can be reported once, in time, with a photo", async () => {
  const made = await delivered();
  assert.equal((await read(made.token)).can_report, true);
  await refused(report(made, "faulty", []), /no_photo/);
  await refused(report(made, "faulty", [Buffer.from("<svg>").toString("base64")]), /bad_photo/);
  await refused(report(made, "faulty", Array(4).fill(jpeg)), /too_many_photos/);
  await refused(report({ ...made, token: crypto.randomUUID() }), /no_order/);
  await must(report(made));
  await refused(report(made), /too_late/);
  const seen = await read(made.token);
  assert.deepEqual([seen.reported, seen.can_report], [true, false]);
  assert.equal((await mine(made.part)).details, "It is torn");

  const old = await delivered();
  sql(`update public.order_shops set finished_at = now() - interval '25 hours' where id = '${old.part}'`);
  await refused(report(old), /too_late/);

  const late = await sent();
  await refused(report(late, "not_arrived", []), /too_late/);
  sql(`update public.orders set paid_at = now() - interval '4 days' where token = '${late.token}'`);
  await refused(report(late), /bad_problem/);
  await must(report(late, "not_arrived", []));
});

test("only the admin settles problems, and a shopper never gets the same money twice", async () => {
  sql("delete from auth.users where phone = '233200000009'");
  admin = connect();
  await must(admin.auth.signInWithOtp({ phone: "233200000009" }));
  await must(admin.auth.verifyOtp({ phone: "233200000009", token: "123456", type: "sms" }));
  sql("insert into private.admins select id from auth.users where phone = '233200000009'");
  await must(admin.rpc("set_pin", { new_pin: "482915" }));
  sql("update public.refunds set status = 'sent'");

  const made = await delivered();
  const decide = (person, new_decision, target = made.part) => person.rpc("decide_problem", { target, new_decision, note: "Seen the photo" });
  await refused(decide(admin, "refund_all"), /no_problem/);
  await must(report(made));
  for (const [name, values] of [
    ["problem_list", {}], ["problem_photos", { target: made.part }], ["decide_problem", { target: made.part, new_decision: "refund_all", note: "" }],
    ["block_shopper", { shopper: "233241234567", block: true }], ["fix_refund", { target: made.part, was_sent: true }],
  ]) {
    await refused(seller.rpc(name, values), /not_admin/);
    await refused(visitor.rpc(name, values), /permission denied/);
  }
  const row = (await must(admin.rpc("problem_list"))).find(({ id }) => id === made.part);
  assert.deepEqual([row.open, row.problem, row.photos, row.packing_photo], [true, "faulty", 1, photo]);
  assert.deepEqual(await must(admin.rpc("problem_photos", { target: made.part })), [jpeg]);
  assert.equal((await admin.storage.from("proof").download(photo)).error, null);
  await must(decide(admin, "refund_items"));
  await refused(decide(admin, "refund_all"), /already_decided/);
  assert.equal(refunds(made.part), "100.00 due");

  // Refused at the door pays back the items by itself. A later decision only adds the rest.
  const back = await sent();
  await must(seller.rpc("report_refused", { target: back.part }));
  assert.equal(refunds(back.part), "100.00 due");
  await must(report(back, "not_arrived", []));
  await must(decide(admin, "refund_all", back.part));
  assert.equal(refunds(back.part), "100.00 due, 20.00 due");

  const late = await sent();
  sql(`update public.orders set paid_at = now() - interval '4 days' where token = '${late.token}'`);
  await must(report(late, "not_arrived", []));
  await refused(decide(admin, "no_refund", late.part), /not_delivered/);
  await must(decide(admin, "refund_all", late.part));
  assert.equal((await read(late.token)).stage, "cancelled");
  await refused(visitor.rpc("rider_deliver", { link: late.rider, typed: late.code }), /not_on_the_way/);
});

test("each refund is sent once, and a failure waits for the admin", async () => {
  await refused(visitor.rpc("claim_refunds", { server_key: "guess" }), /not_server/);
  const batches = await Promise.all(Array.from({ length: 5 }, () => must(claim())));
  const claimed = batches.flat();
  assert.equal(claimed.length, 4);
  assert.equal(new Set(claimed.map(({ id }) => id)).size, 4);
  const finish = (target, failure = null) => visitor.rpc("finish_refund", { server_key: serverKey, target, failure });
  await must(finish(claimed[0].id));
  await must(finish(claimed[1].id, "Not enough balance"));
  assert.deepEqual(await must(claim()), []);
  await must(admin.rpc("fix_refund", { target: claimed[1].id, was_sent: false }));
  assert.deepEqual((await must(claim())).map(({ id }) => id), [claimed[1].id]);
  await must(admin.rpc("fix_refund", { target: claimed[0].id, was_sent: false }));
  assert.deepEqual(await must(claim()), [], "a sent refund stays sent");
});

test("without a code: the shopper can confirm, or the admin accepts the proof", async () => {
  const handed = async () => {
    const made = await sent();
    await must(seller.rpc("report_no_code", { target: made.part, photo, rider: "Kojo Mensah", phone: "233241234567" }));
    return made;
  };
  const one = await handed();
  await must(visitor.rpc("confirm_received", { order_token: crypto.randomUUID(), target: one.part }));
  assert.equal((await read(one.token)).stage, "no_code");
  await must(visitor.rpc("confirm_received", { order_token: one.token, target: one.part }));
  assert.equal((await read(one.token)).stage, "delivered");

  const two = await handed();
  assert.equal((await must(admin.rpc("problem_list"))).find(({ id }) => id === two.part).waiting, true);
  await must(admin.rpc("decide_problem", { target: two.part, new_decision: "no_refund", note: "" }));
  assert.equal((await read(two.token)).stage, "delivered");
  assert.equal(refunds(two.part), "");

  const three = await handed();
  await must(admin.rpc("decide_problem", { target: three.part, new_decision: "refund_all", note: "" }));
  assert.equal((await read(three.token)).stage, "cancelled");
  assert.equal(refunds(three.part), "120.00 due");
});

test("a blocked number cannot order", async () => {
  await must(admin.rpc("block_shopper", { shopper: `23354${String(buyers + 1).padStart(7, "0")}`, block: true }));
  await assert.rejects(order(), /blocked/);
  await must(order());
});

test("sellers are owed the right amount, once, and only at their approved number", async () => {
  sql(`update public.order_shops set payout_id = null, finished_at = null where shop_id = (select id from public.shops where slug = 'delivery-shop')`);
  const age = (part) => sql(`update public.order_shops set finished_at = now() - interval '25 hours' where id = '${part}'`);
  const due = async () => (await must(admin.rpc("payouts_due"))).due.find(({ name }) => name === "Delivery Shop");

  const whole = await delivered();
  assert.equal(await due(), undefined, "not before 24 hours");
  const back = await sent();
  await must(seller.rpc("report_refused", { target: back.part }));
  const open = await delivered();
  await must(report(open));
  const unproven = await sent();
  await must(seller.rpc("report_no_code", { target: unproven.part, photo, rider: "Kojo Mensah", phone: "233241234567" }));
  const refunded = await delivered();
  await must(report(refunded));
  await must(admin.rpc("decide_problem", { target: refunded.part, new_decision: "refund_all", note: "" }));
  for (const { part } of [whole, back, open, unproven, refunded]) age(part);

  // 100 less 8% plus 20 for delivery, and 20 for the package that came back.
  const found = await due();
  assert.equal(found.amount, 132);
  assert.deepEqual(found.orders.map(({ id }) => id).sort(), [whole.part, back.part].sort());
  assert.equal(found.account, null);
  const parts = found.orders.map(({ id }) => id);
  const pay = (person, over = {}) => person.rpc("record_payout", { parts, expected: 132, sent_to: "233241111111", ...over });
  await refused(pay(admin), /account_changed/);
  const shop = sql("select id from public.shops where slug = 'delivery-shop'");
  sql(`insert into private.payout_accounts (shop_id, network, number, holder, active_from, name_checked_at) values ('${shop}', 'MTN', '233241111111', 'Ama Owusu', now(), now());
    insert into private.id_checks (shop_id, card_name, card_number, status) values ('${shop}', 'Ama Owusu', 'GHA-123456789-1', 'approved')`);
  assert.equal((await due()).account.number, "233241111111");
  await refused(pay(seller), /not_admin/);
  await refused(pay(visitor), /permission denied/);
  await refused(pay(admin, { sent_to: "233242222222" }), /account_changed/);
  await refused(pay(admin, { expected: 131 }), /amount_changed/);
  await refused(pay(admin, { parts: [...parts, open.part] }), /amount_changed/);
  const answers = await Promise.all([pay(admin), pay(admin), pay(admin)]);
  assert.equal(answers.filter(({ error }) => !error).length, 1, "paid once, however many taps");
  assert.equal(await due(), undefined);
  const earned = await must(seller.rpc("my_earnings"));
  assert.equal(earned.ready, 0);
  assert.equal(earned.paid[0].amount, 132);
});
