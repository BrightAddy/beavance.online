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

test("codes only go to Ghana numbers, and only once texts are set up", async () => {
  const { error: abroad } = await connect().auth.signInWithOtp({ phone: "447700900000" });
  assert.match(abroad.message, /Ghana/);
  const { error: unset } = await connect().auth.signInWithOtp({ phone: "233241234567" });
  assert.match(unset.message, /not set up/);
});
