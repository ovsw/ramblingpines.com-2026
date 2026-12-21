import { describe, expect, it } from "vitest";
import { getSafeLinkHref } from "./safe-href";

describe("getSafeLinkHref", () => {
  it.each([
    ["/dates-and-rates", "/dates-and-rates/"],
    ["/programs/day-camp?ref=home#rates", "/programs/day-camp/?ref=home#rates"],
    ["/files/menu.pdf", "/files/menu.pdf"],
  ])("gives the internal path %s its public form %s", (href, expected) => {
    expect(getSafeLinkHref(href)).toBe(expected);
  });

  it.each([
    "/",
    "/service-options/",
    "#eligibility",
    "https://example.com/path",
    "http://example.com",
    "mailto:hello@example.com",
    "tel:+16025550123",
  ])("accepts supported href %s", (href) => {
    expect(getSafeLinkHref(href)).toBe(href);
  });

  it.each([
    "javascript:alert(1)",
    "data:text/html,unsafe",
    "relative/path",
    "www.example.com",
    "//example.com/path",
    "/\\evil.example/path",
    "https:/example.com",
    "https:\\evil.example/path",
    "",
  ])("rejects unsupported href %s", (href) => {
    expect(getSafeLinkHref(href)).toBeNull();
  });
});
