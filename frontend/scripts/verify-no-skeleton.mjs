/**
 * Verify every known published route against a running production server.
 *
 * From the repository root:
 *   pnpm --dir frontend build
 *   pnpm --dir frontend start
 *   node frontend/scripts/verify-no-skeleton.mjs
 *
 * Set VERIFY_BASE_URL when the server is not at http://127.0.0.1:3000.
 */

import { createClient } from "@sanity/client";
import { fileURLToPath } from "node:url";

import { findUnrenderedSections } from "./unrendered-sections.mjs";

const EXPECTED_DATASET = "production";

// process.loadEnvFile requires Node 20.12+ / 21.7+; fail with a clear message
// instead of a TypeError on older runtimes.
if (typeof process.loadEnvFile !== "function") {
  throw new Error("This script requires Node.js 20.12 or newer.");
}
// Load env before reading VERIFY_BASE_URL so a value in .env.local is honored.
process.loadEnvFile(fileURLToPath(new URL("../.env.local", import.meta.url)));
const baseUrl = new URL(process.env.VERIFY_BASE_URL || "http://127.0.0.1:3000");

if (process.env.NEXT_PUBLIC_SANITY_DATASET !== EXPECTED_DATASET) {
  throw new Error(
    `Refusing to query Sanity: NEXT_PUBLIC_SANITY_DATASET must equal ${EXPECTED_DATASET}.`,
  );
}

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
if (!projectId) throw new Error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID.");

const client = createClient({
  apiVersion: process.env.NEXT_PUBLIC_SANITY_API_VERSION || "2024-10-31",
  dataset: EXPECTED_DATASET,
  perspective: "published",
  projectId,
  stega: false,
  token: process.env.SANITY_API_READ_TOKEN,
  useCdn: false,
});

// These mirror the complete published queries used by generateStaticParams.
const SECTIONS_PROJECTION = `"sections": coalesce(blocks[]{_key, _type}, [])`;
const PAGES_SLUGS_QUERY = `*[_type == "page" && defined(slug)]{slug, ${SECTIONS_PROJECTION}}`;
const HOME_SECTIONS_QUERY = `*[_id == "homePage" && _type == "homePage"][0]{${SECTIONS_PROJECTION}}`;
const forbiddenMarkers = [
  // A Scaffold is a Building-phase placeholder; see components/blocks/scaffold.tsx.
  ["page builder scaffold", /<section\b[^>]*\sdata-scaffold(?:=|\s|>)/i],
  ["aria-busy loader", /\saria-busy(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?(?:\s|>)/i],
  ["page loader label", /Page content loading/i],
  ["footer loader label", /Site footer loading/i],
  ["page eyebrow skeleton", /h-4 w-28 animate-pulse/],
  ["page card skeleton", /h-36 animate-pulse/],
  ["footer column skeleton", /h-40 animate-pulse/],
];

function normalizeSlug(value) {
  if (typeof value !== "string") return undefined;
  const slug = value.replace(/^\/+|\/+$/g, "");
  return slug || undefined;
}

function routeFromSlug(slug) {
  // The Website serves every page with a trailing slash.
  return `/${slug.split("/").map(encodeURIComponent).join("/")}/`;
}

function findForbiddenMarkers(body) {
  return forbiddenMarkers
    .filter(([, pattern]) => pattern.test(body))
    .map(([label]) => label);
}

const [pages, home] = await Promise.all([
  client.fetch(PAGES_SLUGS_QUERY),
  client.fetch(HOME_SECTIONS_QUERY),
]);

const pageSlugs = new Set(
  pages.flatMap(({ slug }) => {
    const normalized = normalizeSlug(slug?.current);
    return normalized ? [normalized] : [];
  }),
);
const knownRoutes = new Map([["/", "home"]]);
for (const slug of pageSlugs) knownRoutes.set(routeFromSlug(slug), "page");
// The Page Builder sections each route must draw, by route.
const routeSections = new Map([["/", home?.sections ?? []]]);
for (const { slug, sections } of pages) {
  const normalized = normalizeSlug(slug?.current);
  if (!normalized) continue;
  const route = routeFromSlug(normalized);
  if (!routeSections.has(route)) routeSections.set(route, sections);
}
let unknownSlug = `verify-no-skeleton-${crypto.randomUUID()}`;
while (pageSlugs.has(unknownSlug))
  unknownSlug = `verify-no-skeleton-${crypto.randomUUID()}`;
const unknownRoutes = new Map([[`/${unknownSlug}`, "unknown content"]]);

const failures = [];
const familyCounts = new Map();
let followedRedirectCount = 0;

async function verifyRoute(path, family, expectedStatus) {
  familyCounts.set(family, (familyCounts.get(family) || 0) + 1);
  let response;
  let body;
  try {
    response = await fetch(new URL(path, baseUrl), {
      headers: { accept: "text/html" },
      method: "GET",
      redirect: "follow",
    });
    body = await response.text();
  } catch (error) {
    failures.push(`${path} (${family}): GET failed: ${error.message}`);
    return;
  }

  const problems = [];
  if (response.redirected) {
    followedRedirectCount += 1;
    if (new URL(response.url).origin !== baseUrl.origin) {
      problems.push(`redirect left the tested server for ${response.url}`);
    }
  }
  if (response.status !== expectedStatus) {
    problems.push(`expected ${expectedStatus}, received ${response.status}`);
  }

  const foundForbiddenMarkers = findForbiddenMarkers(body);
  if (foundForbiddenMarkers.length) {
    problems.push(`found ${foundForbiddenMarkers.join(", ")}`);
  }

  if (expectedStatus === 200) {
    // A redirected route shows another page, with that page's sections.
    const unrendered = response.redirected
      ? []
      : findUnrenderedSections(body, routeSections.get(path) ?? []);
    if (unrendered.length) {
      problems.push(`sections not shown: ${unrendered.join(", ")}`);
    }
    // The real header and footer mark themselves "ready"; their fallbacks
    // (components/header/index.tsx, components/footer/index.tsx) say
    // "unavailable".
    if (!/<header\b[^>]*\bdata-header-state="ready"/i.test(body)) {
      problems.push("missing ready site header");
    }
    if (!/aria-label="Main navigation"/i.test(body)) {
      problems.push("missing real main navigation");
    }
    if (!/<footer\b[^>]*\bdata-footer-state="ready"/i.test(body)) {
      problems.push("missing ready site footer");
    }
  }

  if (problems.length)
    failures.push(`${path} (${family}): ${problems.join("; ")}`);
}

for (const [path, family] of knownRoutes) await verifyRoute(path, family, 200);
for (const [path, family] of unknownRoutes)
  await verifyRoute(path, family, 404);

if (failures.length) {
  console.error(`FAIL: ${failures.length} route verification problem(s):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(
    `PASS: ${knownRoutes.size} known routes returned 200 with real header/footer HTML, no Scaffold sections, no section that draws nothing, and no route/layout fallback markers.`,
  );
  console.log(
    `PASS: ${unknownRoutes.size} unknown routes returned 404 with no route/layout fallback markers.`,
  );
  console.log(
    `Route inventory: ${[...familyCounts].map(([family, count]) => `${family}=${count}`).join(", ")}.`,
  );
  console.log(
    `Redirected known routes followed to real HTML: ${followedRedirectCount}.`,
  );
}
