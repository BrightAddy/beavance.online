// Checks shoppers' passwords against a database running on this computer.
// Run with: npm run db:start && npm run db:reset && npm run test:db
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { before, test } from "node:test";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const key = process.env.SUPABASE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";
const phone = "233200000002";
const password = "kente cloth 7";

const connect = () => createClient(url, key, { auth: { persistSession: false } });
const sql = (text) => execFileSync("psql", ["postgresql://postgres:postgres@127.0.0.1:54322/postgres", "-Atqc", text], { encoding: "utf8" }).trim();
let first, second;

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

async function withCode() {
  const client = connect();
  sql(`update auth.users set confirmation_sent_at = null, recovery_sent_at = null where phone = '${phone}'`);
  await must(client.auth.signInWithOtp({ phone }));
  await must(client.auth.verifyOtp({ phone, token: "123456", type: "sms" }));
  return client;
}

const state = async (client) => (await must(client.rpc("password_state"))).state;
const enter = (client, typed = password) => must(client.rpc("enter_password", { password: typed }));

/** Runs with the last code counting for no time at all, as if it were too old. */
async function withOldCode(work) {
  const lasts = (time) =>
    sql(`create or replace function private.code_lasts() returns interval language sql immutable set search_path = '' as $$ select interval '${time}' $$`);
  lasts("0 hours");
  try {
    await work();
  } finally {
    lasts("12 hours");
  }
}

before(async () => {
  sql(`delete from auth.users where phone = '${phone}'`);
  first = await withCode();
});

test("a new shopper chooses a password that is not easy to guess", async () => {
  assert.equal(await state(first), "none");
  await refused(connect().rpc("password_state"), /permission denied/);
  await refused(first.rpc("set_password", { new_password: "short" }), /bad_password/);
  await refused(first.rpc("set_password", { new_password: "é".repeat(40) }), /bad_password/);
  for (const easy of ["12345678", "Password1", "aaaaaaaa", "0200000002", "beavance123"]) {
    await refused(first.rpc("set_password", { new_password: easy }), /weak_password/);
  }
  await must(first.rpc("set_password", { new_password: password }));
  assert.equal(await state(first), "ok");
});

test("a new phone needs the password after its code", async () => {
  second = await withCode();
  assert.equal(await state(second), "needed");
  assert.equal(await enter(second, "not the one"), "wrong");
  assert.equal(await enter(second), "ok");
  assert.equal(await state(second), "ok");
});

test("logging out locks this phone only, and the password alone opens it again", async () => {
  await must(second.rpc("log_out"));
  assert.equal(await state(second), "needed");
  assert.equal(await state(first), "ok");
  assert.equal(await enter(second), "ok");
});

test("after 12 hours a log-in needs a new code, but nobody is logged out", async () => {
  assert.equal(sql("select private.code_lasts()"), "12:00:00");
  await must(second.rpc("log_out"));
  await withOldCode(async () => {
    assert.equal(await state(first), "ok");
    assert.equal(await enter(second, "not the one"), "wrong");
    assert.equal(await enter(second), "code_needed");
    assert.equal(await state(second), "needed");
  });
  assert.equal(await enter(second), "ok");
});

test("five wrong passwords lock the account, even all at once", async () => {
  await must(second.rpc("log_out"));
  const guesses = await Promise.all(Array.from({ length: 12 }, (_, i) => enter(second, `guess number ${i}`)));
  assert.equal(guesses.filter((answer) => answer === "wrong").length, 4);
  assert.equal(guesses.filter((answer) => answer === "locked").length, 8);
  assert.equal(await enter(second), "locked");
  // Someone already logged in is left alone.
  assert.equal(await state(first), "ok");
});

test("a forgotten password is replaced with a fresh code, and other phones must give the new one", async () => {
  await must(second.rpc("set_password", { new_password: "waakye at noon" }));
  assert.equal(await state(second), "ok");
  assert.equal(await state(first), "needed");
  assert.equal(await enter(first), "wrong");
  assert.equal(await enter(first, "waakye at noon"), "ok");

  // With an old code, knowing the phone is not enough to replace it.
  const real = sql("select pg_get_functiondef('private.has_fresh_code()'::regprocedure)");
  sql("create or replace function private.has_fresh_code() returns boolean language sql stable set search_path = '' as $$ select false $$");
  try {
    await refused(first.rpc("set_password", { new_password: "another one 5" }), /code_needed/);
  } finally {
    sql(real);
  }
});
