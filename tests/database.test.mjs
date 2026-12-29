// Checks the rules in supabase/migrations against a database running on this computer.
// Run with: npm run db:start && npm run db:reset && npm run test:db
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { before, test } from "node:test";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const key = process.env.SUPABASE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";
const database = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

const connect = () => createClient(url, key, { auth: { persistSession: false } });
const sql = (text) => execFileSync("psql", [database, "-Atqc", text], { encoding: "utf8" }).trim();

async function signIn(phone) {
  const client = connect();
  // The sign-in service allows one code every few seconds for each number.
  sql(`update auth.users set confirmation_sent_at = null, recovery_sent_at = null where phone = '${phone}'`);
  assert.ifError((await client.auth.signInWithOtp({ phone })).error);
  const { data, error } = await client.auth.verifyOtp({ phone, token: "123456", type: "sms" });
  assert.ifError(error);
  return { client, id: data.user.id };
}

const shop = {
  seller_name: "Ama Mensah",
  shop_name: "Test Closet",
  shop_slug: "test-closet",
  shop_category: "Fashion",
  shop_area: "Osu",
  shop_city: "Accra",
  shop_tiktok: "https://tiktok.com/@testcloset",
  shop_instagram: "https://instagram.com/testcloset",
  shop_facebook: "https://facebook.com/testcloset",
  shop_about: "",
};

const item = (id, over = {}) => ({
  target: null,
  item_name: "Red dress",
  item_category: "Fashion",
  item_price: 380,
  item_description: "",
  item_photos: [`${id}/one`],
  item_option_label: "Size",
  stock: [
    { option: "12", quantity: 1 },
    { option: "14", quantity: 3 },
  ],
  ...over,
});

const pin = "482915";
const visitor = connect();
let ama, kofi, admin, dress;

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

const stockOf = async (client, id) =>
  Object.fromEntries((await must(client.from("item_stock").select().eq("item_id", id))).map((row) => [row.option, row.quantity]));

before(async () => {
  sql("delete from auth.users where phone in ('233200000001', '233200000002', '233200000009')");
  [ama, kofi, admin] = [await signIn("233200000001"), await signIn("233200000002"), await signIn("233200000009")];
  sql(`insert into private.admins values ('${admin.id}')`);
  for (const { client } of [ama, kofi, admin]) await must(client.rpc("set_pin", { new_pin: pin }));
});

test("a shop can be opened once, under a free link", async () => {
  await refused(visitor.rpc("open_shop", shop), /permission denied/);
  await refused(ama.client.rpc("open_shop", { ...shop, shop_slug: "admin" }), /link_taken/);
  await refused(ama.client.rpc("open_shop", { ...shop, shop_tiktok: "javascript:alert(1)//tiktok.com/x" }), /check constraint/);
  await refused(ama.client.rpc("open_shop", { ...shop, shop_tiktok: "https://eviltiktok.com/x" }), /check constraint/);
  await refused(ama.client.rpc("open_shop", { ...shop, shop_facebook: "https://tiktok.com/@x" }), /check constraint/);
  await must(ama.client.rpc("open_shop", shop));
  await refused(ama.client.rpc("open_shop", { ...shop, shop_slug: "second-shop" }), /duplicate key/);
  await refused(kofi.client.rpc("open_shop", shop), /link_taken/);
  // Kofi has no page anywhere.
  const noPages = { shop_tiktok: null, shop_instagram: null, shop_facebook: null };
  await must(kofi.client.rpc("open_shop", { ...shop, ...noPages, shop_name: "Kofi", shop_slug: "test-kofi" }));
});

test("nothing shows until the admin approves", async () => {
  dress = await must(ama.client.rpc("save_item", item(ama.id)));
  assert.equal((await must(visitor.from("shops").select().eq("slug", "test-closet"))).length, 0);
  assert.equal((await must(visitor.from("items").select().eq("id", dress))).length, 0);
  assert.deepEqual(await stockOf(visitor, dress), {});
  assert.equal((await must(kofi.client.from("items").select().eq("id", dress))).length, 0);
  assert.deepEqual(await stockOf(ama.client, dress), { 12: 1, 14: 3 });
});

test("only the admin can approve", async () => {
  const [{ id }] = await must(admin.client.from("shops").select().eq("slug", "test-closet"));
  await refused(ama.client.rpc("review_shop", { target: id, new_status: "approved", new_note: null }), /not_admin/);
  await refused(ama.client.from("shops").update({ status: "approved" }).eq("id", id), /permission denied/);
  await must(admin.client.rpc("review_shop", { target: id, new_status: "approved", new_note: null }));
  assert.equal((await must(visitor.from("items").select().eq("id", dress))).length, 1);
});

test("names and phone numbers stay private", async () => {
  await refused(visitor.from("sellers").select(), /permission denied/);
  assert.equal((await must(kofi.client.from("sellers").select())).length, 1);
  const seen = await must(admin.client.from("sellers").select().eq("user_id", ama.id));
  assert.equal(seen[0].phone, "233200000001");
  assert.equal(Number(seen[0].commission_percent), 8);
});

test("sellers cannot touch each other's items or photos", async () => {
  await refused(kofi.client.rpc("save_item", item(kofi.id, { target: dress })), /no_item/);
  await refused(kofi.client.rpc("save_item", item(ama.id)), /bad_photo/);
  await refused(kofi.client.rpc("change_stock", { target: dress, choice: "12", change: -1 }), /none_left/);
  await must(kofi.client.rpc("delete_item", { target: dress }));
  await must(kofi.client.rpc("set_item_hidden", { target: dress, hide: true }));
  assert.equal((await must(visitor.from("items").select().eq("id", dress))).length, 1);

  const photo = new Blob([new Uint8Array(10)], { type: "image/jpeg" });
  await refused(kofi.client.storage.from("photos").upload(`${ama.id}/x-480.jpg`, photo), /row-level security/);
  await refused(visitor.storage.from("photos").upload("x-480.jpg", photo), /row-level security/);
  await must(kofi.client.storage.from("photos").upload(`${kofi.id}/x-480.jpg`, photo));
});

test("twenty taps at once sell the last one only once", async () => {
  const taps = await Promise.all(Array.from({ length: 20 }, () => ama.client.rpc("change_stock", { target: dress, choice: "12", change: -1 })));
  assert.equal(taps.filter(({ error }) => !error).length, 1);
  assert.deepEqual(await stockOf(visitor, dress), { 12: 0, 14: 3 });
});

test("saving a form that was open during a sale keeps the sale", async () => {
  // The form opened with 3 in size 14. One sold, then the seller saved with a new price and one more in stock.
  await must(ama.client.rpc("change_stock", { target: dress, choice: "14", change: -1 }));
  await must(
    ama.client.rpc(
      "save_item",
      item(ama.id, {
        target: dress,
        item_price: 350,
        stock: [
          { option: "14", quantity: 4, was: 3 },
          { option: "16", quantity: 2 },
        ],
      }),
    ),
  );
  assert.deepEqual(await stockOf(visitor, dress), { 14: 3, 16: 2 });
});

test("an item the admin takes down stays down", async () => {
  await must(admin.client.rpc("set_item_blocked", { target: dress, block: true }));
  await must(ama.client.rpc("set_item_hidden", { target: dress, hide: false }));
  assert.equal((await must(visitor.from("items").select().eq("id", dress))).length, 0);
  await must(admin.client.rpc("set_item_blocked", { target: dress, block: false }));
});

test("a refused shop goes back in the queue when changed, a paused one does not", async () => {
  const [{ id }] = await must(admin.client.from("shops").select().eq("slug", "test-closet"));
  const { seller_name, shop_slug, ...details } = shop;
  const status = async () => (await must(ama.client.from("shops").select().eq("id", id)))[0].status;

  await must(admin.client.rpc("review_shop", { target: id, new_status: "refused", new_note: "Wrong link" }));
  await must(ama.client.rpc("update_shop", details));
  assert.equal(await status(), "pending");
  await must(admin.client.rpc("review_shop", { target: id, new_status: "paused", new_note: null }));
  await must(ama.client.rpc("update_shop", details));
  assert.equal(await status(), "paused");
  assert.equal((await must(visitor.from("items").select().eq("id", dress))).length, 0);
});

test("a new sign-in can do nothing until it gives the PIN", async () => {
  await refused(visitor.rpc("pin_state"), /permission denied/);
  const { client } = await signIn("233200000001");
  assert.equal(await must(client.rpc("pin_state")), "needed");
  await refused(client.rpc("change_stock", { target: dress, choice: "14", change: -1 }), /pin_needed/);
  await refused(client.rpc("my_payout"), /pin_needed/);
  await refused(client.rpc("set_pin", { new_pin: "739164" }), /pin_exists/);
  const photo = new Blob([new Uint8Array(10)], { type: "image/jpeg" });
  await refused(client.storage.from("photos").upload(`${ama.id}/y-480.jpg`, photo), /row-level security/);

  const boss = await signIn("233200000009");
  assert.equal(await must(boss.client.rpc("am_i_admin")), true);
  assert.equal((await must(boss.client.from("sellers").select())).length, 0);
  await refused(boss.client.rpc("all_payouts"), /not_admin/);

  assert.equal(await must(client.rpc("enter_pin", { pin })), "ok");
  await must(client.rpc("my_payout"));
  assert.equal(await must(ama.client.rpc("pin_state")), "ok");
});

test("easy PINs are refused, and guessing locks after five tries even all at once", async () => {
  await refused(kofi.client.rpc("change_pin", { old_pin: pin, new_pin: "123456" }), /weak_pin/);
  await refused(kofi.client.rpc("change_pin", { old_pin: pin, new_pin: "777777" }), /weak_pin/);
  await refused(kofi.client.rpc("change_pin", { old_pin: pin, new_pin: "48291" }), /bad_pin/);
  const thief = await signIn("233200000002");
  const guesses = await Promise.all(Array.from({ length: 12 }, (_, i) => must(thief.client.rpc("enter_pin", { pin: String(200000 + i) }))));
  assert.equal(guesses.filter((answer) => answer === "wrong").length, 4);
  assert.equal(guesses.filter((answer) => answer === "locked").length, 8);
  // Not even the right one works now.
  assert.equal(await must(thief.client.rpc("enter_pin", { pin })), "locked");
  sql(`update private.pins set locked_until = now() where user_id = '${kofi.id}'`);
  assert.equal(await must(thief.client.rpc("enter_pin", { pin })), "ok");
  // A new PIN puts every other phone out.
  assert.equal(await must(kofi.client.rpc("change_pin", { old_pin: pin, new_pin: "739164" })), "ok");
  assert.equal(await must(thief.client.rpc("pin_state")), "needed");
  assert.equal(await must(kofi.client.rpc("pin_state")), "ok");
});

test("nobody is paid until the admin has checked the card and the number", async () => {
  const account = { pin, account_network: "MTN", account_number: "233241112223", account_holder: "Ama Mensah" };
  const owner = sql("select id from public.shops where slug = 'test-closet'");
  const paidTo = () => sql(`select number from private.payout_account('${owner}')`);
  const photo = new Blob([new Uint8Array(10)], { type: "image/jpeg" });
  const card = { card_name: "Mensah Ama Serwaa", card_number: "GHA-123456789-0", card_photo: `${ama.id}/card.jpg` };

  await refused(ama.client.rpc("send_id", card), /account_first/);
  assert.equal(await must(ama.client.rpc("save_payout_account", { ...account, pin: "000001" })), "wrong");
  assert.equal(await must(ama.client.rpc("save_payout_account", account)), "ok");
  await refused(ama.client.rpc("send_id", card), /bad_photo/);
  await must(ama.client.storage.from("ids").upload(card.card_photo, photo));
  await refused(kofi.client.storage.from("ids").upload(`${ama.id}/z.jpg`, photo), /row-level security/);
  await refused(ama.client.rpc("send_id", { ...card, card_name: "Yaw Boateng" }), /name_differs/);
  await must(ama.client.rpc("send_id", card));
  await refused(ama.client.rpc("send_id", card), /id_sent/);
  assert.equal(paidTo(), "");

  // Only the admin can open the photo.
  assert.ok((await visitor.storage.from("ids").download(card.card_photo)).error);
  assert.ok((await kofi.client.storage.from("ids").download(card.card_photo)).error);
  assert.ok((await ama.client.storage.from("ids").download(card.card_photo)).error);
  await must(admin.client.storage.from("ids").download(card.card_photo));

  const seen = (await must(admin.client.rpc("all_payouts")))[owner];
  assert.equal(seen.card.number, card.card_number);
  await refused(ama.client.rpc("review_id", { target: owner, account: seen.account.id, approve: true, new_note: null }), /not_admin/);
  await must(admin.client.rpc("review_id", { target: owner, account: seen.account.id, approve: true, new_note: null }));
  assert.equal(paidTo(), "233241112223");
  await refused(admin.client.rpc("forget_id_photo", { target: owner }), /photo_left/);
  await must(admin.client.storage.from("ids").remove([card.card_photo]));
  await must(admin.client.rpc("forget_id_photo", { target: owner }));
  assert.equal((await must(ama.client.rpc("my_payout"))).card.photo, null);
});

test("a changed payout number needs a fresh code, waits 24 hours and can be stopped", async () => {
  const owner = sql("select id from public.shops where slug = 'test-closet'");
  const paidTo = () => sql(`select number from private.payout_account('${owner}')`);
  const change = { pin, account_network: "Telecel", account_number: "233201112223", account_holder: "Ama Serwaa Mensah" };
  const wait = () => sql(`update private.payout_accounts set active_from = now() where shop_id = '${owner}' and cancelled_at is null and active_from > now()`);

  // Proves the age of the code matters, not only that there was one.
  const old = JSON.stringify({ amr: [{ method: "otp", timestamp: Math.floor(Date.now() / 1000) - 700 }] });
  assert.equal(sql(`select set_config('request.jwt.claims', '${old}', false); select private.has_fresh_code()`).split("\n").at(-1), "f");

  await refused(ama.client.rpc("save_payout_account", { ...change, account_holder: "Yaw Boateng" }), /name_differs/);
  assert.equal(await must(ama.client.rpc("save_payout_account", change)), "ok");
  const { account, waiting } = await must(ama.client.rpc("my_payout"));
  assert.equal(account.number, "233241112223");
  assert.equal(waiting.number, change.account_number);
  assert.ok(new Date(waiting.active_from) - Date.now() > 23.9 * 3600_000);
  assert.equal(paidTo(), "233241112223");

  await must(ama.client.rpc("stop_payout_change"));
  wait();
  assert.equal(paidTo(), "233241112223");

  // Once it starts, it is still not paid before the admin has checked the name.
  await must(ama.client.rpc("save_payout_account", change));
  wait();
  assert.equal(paidTo(), "");
  const next = (await must(admin.client.rpc("all_payouts")))[owner].account.id;
  await refused(ama.client.rpc("review_account", { target: next, approve: true }), /not_admin/);
  await must(admin.client.rpc("review_account", { target: next, approve: true }));
  assert.equal(paidTo(), change.account_number);
});

test("the admin can clear a forgotten PIN", async () => {
  const owner = sql("select id from public.shops where slug = 'test-closet'");
  await refused(kofi.client.rpc("reset_pin", { target: owner }), /not_admin/);
  await must(admin.client.rpc("reset_pin", { target: owner }));
  assert.equal(await must(ama.client.rpc("pin_state")), "none");
  await refused(ama.client.rpc("my_payout"), /pin_needed/);
});

test("names match in any order, with a missing middle name", () => {
  const match = (a, b) => sql(`select private.names_match('${a}', '${b}')`);
  assert.equal(match("Ama Serwaa Mensah", "MENSAH AMA"), "t");
  assert.equal(match("Kɔfi Ɛnyo", "ɛnyo kɔfi"), "t");
  assert.equal(match("Ama Mensah", "Ama Boateng"), "f");
  assert.equal(match("Ama", "Ama Mensah"), "f");
});

test("codes only go to Ghana numbers, and only once texts are set up", async () => {
  const { error: abroad } = await connect().auth.signInWithOtp({ phone: "447700900000" });
  assert.match(abroad.message, /Ghana/);
  const { error: unset } = await connect().auth.signInWithOtp({ phone: "233241234567" });
  assert.match(unset.message, /not set up/);
});
