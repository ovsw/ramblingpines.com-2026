import assert from "node:assert/strict";
import test from "node:test";

import {
  isApplicationPath,
  isReservedPagePath,
  normalizePublicPath,
  pagePath,
  withTrailingSlash,
} from "./content-routes.ts";

test("gives an internal path its public form with an ending slash", () => {
  assert.equal(withTrailingSlash("/"), "/");
  assert.equal(withTrailingSlash("/about"), "/about/");
  assert.equal(withTrailingSlash("/about/"), "/about/");
  assert.equal(withTrailingSlash("/programs/day-camp"), "/programs/day-camp/");
  assert.equal(withTrailingSlash("/about?a=1#top"), "/about/?a=1#top");
  assert.equal(withTrailingSlash("/about#top"), "/about/#top");
  assert.equal(withTrailingSlash("/sitemap.xml"), "/sitemap.xml");
  assert.equal(withTrailingSlash("https://example.com/a"), "https://example.com/a");
});

test("resolves every routed document type without an ending slash", () => {
  assert.equal(pagePath("/about/"), "/about");
  assert.equal(
    pagePath("/staff/available-positions/"),
    "/staff/available-positions",
  );
});

test("rejects missing and malformed routed slugs", () => {
  for (const slug of [
    undefined,
    "",
    "/",
    "Uppercase",
    "under_score",
    "two//segments",
    "two/Bad",
  ]) {
    assert.equal(pagePath(slug), null, String(slug));
  }
  for (const slug of [
    undefined,
    "",
    "/",
    "two/segments",
    "Uppercase",
    "under_score",
  ]) {
  }
});

test("normalizes safe internal paths and rejects unsafe values", () => {
  assert.equal(normalizePublicPath(" /old/path/ "), "/old/path");
  assert.equal(normalizePublicPath("https://example.com"), "");
  assert.equal(normalizePublicPath("/old?preview=true"), "");
  assert.equal(normalizePublicPath("/old#section"), "");
  assert.equal(normalizePublicPath("/bad\\path"), "");
});

test("recognizes application-owned routes", () => {
  for (const path of [
    "/",
    "/contact/thanks",
    "/api/draft-mode/enable",
    "/_next/static/file.js",
    "/robots.txt",
    "/sitemap.xml",
  ]) {
    assert.equal(isApplicationPath(path), true, path);
  }
  assert.equal(isApplicationPath("/about"), false);
  assert.equal(isApplicationPath("/blog/first-post"), false);
  assert.equal(isApplicationPath("/blog/category/news"), false);
});

test("allows former blog paths for editor-created pages", () => {
  assert.equal(isReservedPagePath("/blog/first-post"), false);
  assert.equal(isReservedPagePath("/staff/available-positions"), false);
});
