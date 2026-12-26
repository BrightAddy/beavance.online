// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { pageLink, pageName } from "../src/lib/seller/page-link.ts";

test("a name becomes a link, and back", () => {
  for (const [app, typed, link, shown] of [
    ["TikTok", " @amas.closet_1 ", "https://tiktok.com/@amas.closet_1", "amas.closet_1"],
    ["Instagram", "amascloset", "https://instagram.com/amascloset", "amascloset"],
    ["Facebook", "amas.closet", "https://facebook.com/amas.closet", "amas.closet"],
    ["Facebook", "Ama's Closet & Co", "https://facebook.com/search/pages/?q=Ama's%20Closet%20%26%20Co", "Ama's Closet & Co"],
  ]) {
    assert.equal(pageLink(app, typed), link);
    assert.equal(pageName(app, link), shown);
  }
});

test("a pasted link to a page leaves its name", () => {
  assert.equal(pageName("TikTok", "https://www.tiktok.com/@ama?lang=en"), "ama");
  assert.equal(pageName("Instagram", "instagram.com/ama/"), "ama");
  assert.equal(pageName("Facebook", "https://m.facebook.com/amascloset"), "amascloset");
});

test("any other link on the app is kept", () => {
  for (const [app, link] of [
    ["TikTok", "https://vm.tiktok.com/ZMabc/"],
    ["Facebook", "https://www.facebook.com/profile.php?id=100"],
    ["Facebook", "https://www.facebook.com/share/abc123/"],
  ]) {
    assert.equal(pageName(app, link), link);
    assert.equal(pageLink(app, link), link);
  }
});

test("anything else is refused", () => {
  for (const [app, typed] of [
    ["TikTok", ""],
    ["TikTok", "Ama's Closet"],
    ["TikTok", "https://www.instagram.com/ama"],
    ["Instagram", "https://eviltiktok.com/x"],
    ["Facebook", "https://evilfacebook.com/x"],
    ["Facebook", "https://facebook.com.evil.com/x"],
    ["Facebook", "javascript:alert(1)"],
    ["Facebook", "@"],
  ]) {
    assert.equal(pageLink(app, typed), null, `${app}: ${typed}`);
  }
});
