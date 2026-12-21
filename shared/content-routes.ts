export type RoutedDocumentType = "page";

const ROUTE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function cleanSlug(value?: string | null) {
  return value?.trim().replace(/^\/+|\/+$/g, "") ?? "";
}

export function isRouteSlug(value?: string | null) {
  return Boolean(value && ROUTE_SLUG_PATTERN.test(value));
}

export function isPageSlug(value?: string | null) {
  const slug = cleanSlug(value);
  return Boolean(slug && slug.split("/").every(isRouteSlug));
}

export function pagePath(value?: string | null) {
  const slug = cleanSlug(value);
  return isPageSlug(slug) ? `/${slug}` : null;
}

export function routedDocumentPath(
  documentType: RoutedDocumentType,
  value?: string | null,
) {
  return pagePath(value);
}

export function normalizePublicPath(value?: string | null) {
  const trimmed = value?.trim();
  if (
    !trimmed ||
    !trimmed.startsWith("/") ||
    trimmed.includes("\\") ||
    trimmed.includes("?") ||
    trimmed.includes("#")
  ) {
    return "";
  }

  const segments = trimmed.split("/").filter(Boolean);
  return segments.length ? `/${segments.join("/")}` : "/";
}

/**
 * The public form of an internal path: it ends with a slash, as every indexed
 * URL of the old site does. File paths (`/sitemap.xml`) stay as they are, and
 * a query string or fragment stays after the slash. `trailingSlash` in the
 * Next.js config serves this form and redirects the other one to it.
 */
export function withTrailingSlash(value: string) {
  const suffixStart = value.search(/[?#]/);
  const path = suffixStart === -1 ? value : value.slice(0, suffixStart);
  const suffix = suffixStart === -1 ? "" : value.slice(suffixStart);
  if (!path.startsWith("/") || path.endsWith("/")) return value;
  const lastSegment = path.slice(path.lastIndexOf("/") + 1);
  return lastSegment.includes(".") ? value : `${path}/${suffix}`;
}

/** Paths owned by the application rather than an editor-created document. */
export function isApplicationPath(value?: string | null) {
  const path = normalizePublicPath(value);
  if (!path) return false;

  if (
    path === "/" ||
    path === "/contact/thanks" ||
    path === "/favicon.ico" ||
    path === "/robots.txt" ||
    path === "/sitemap.xml"
  ) {
    return true;
  }

  if (path === "/api" || path.startsWith("/api/")) return true;
  if (path === "/_next" || path.startsWith("/_next/")) return true;
  return false;
}

/** Paths that an editor-created page cannot own. */
export function isReservedPagePath(value?: string | null) {
  const path = normalizePublicPath(value);
  return Boolean(path && isApplicationPath(path));
}
