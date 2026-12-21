import assert from "node:assert/strict";
import test from "node:test";

import { hasExamplePrefix, stripExamplePrefix } from "./form-example.ts";

test("finds a typed e.g. and leaves words that start with eg", () => {
  for (const value of ["e.g. Princeton", "E.g: Princeton", "eg. Princeton", "eg Princeton", "e. g. Princeton"]) {
    assert.equal(hasExamplePrefix(value), true, value);
    assert.equal(stripExamplePrefix(value), "Princeton", value);
  }
  for (const value of ["Egypt", "Eggs", "Princeton", ""]) {
    assert.equal(hasExamplePrefix(value), false, value);
    assert.equal(stripExamplePrefix(value), value, value);
  }
});
