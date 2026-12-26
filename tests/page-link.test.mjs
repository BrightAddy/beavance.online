// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { pageLink, pageName } from "../src/lib/seller/page-link.ts";

test("a name becomes a link, and back", () => {
  for (const [app, typed, link, shown] of [
    ["TikTok", " @amas.closet_1 ", "https://www.tiktok.com/@amas.closet_1", "amas.closet_1"],
    ["Instagram", "amascloset", "https://www.instagram.com/amascloset", "amascloset"],
    ["Facebook", "amas.closet", "https://www.facebook.com/amas.closet", "amas.closet"],
    ["Facebook", "Ama's Closet & Co", "https://www.facebook.com/search/pages/?q=Ama's%20Closet%20%26%20Co", "Ama's Closet & Co"],
  ]) {
    assert.equal(pageLink(app, typed), link);
    assert.equal(pageName(app, link), shown);
  }
});

test("a pasted link is kept", () => {
  assert.equal(pageLink("TikTok", "tiktok.com/@ama?lang=en"), "https://tiktok.com/@ama?lang=en");
  assert.equal(pageLink("TikTok", "http://VM.tiktok.com/ZMabc/"), "https://vm.tiktok.com/ZMabc/");
  assert.equal(pageLink("Facebook", "https://www.facebook.com/profile.php?id=100"), "https://www.facebook.com/profile.php?id=100");
  assert.equal(pageName("Facebook", "https://www.facebook.com/profile.php?id=100"), "https://www.facebook.com/profile.php?id=100");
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
