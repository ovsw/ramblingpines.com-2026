// "e.g." at the start of an example answer, in the forms an editor types it:
// "e.g. ", "e.g: ", "eg. ", "eg ". A word such as "Egypt" does not match.
const EXAMPLE_PREFIX = /^\s*(?:e\.\s*g\.?|eg\.|eg(?=[\s:,]))[\s:,]*/i;

export function hasExamplePrefix(value?: string | null) {
  return EXAMPLE_PREFIX.test(value ?? "");
}

/** The example without a typed "e.g."; the Website adds its own. */
export function stripExamplePrefix(value?: string | null) {
  return (value ?? "").replace(EXAMPLE_PREFIX, "").trim();
}
