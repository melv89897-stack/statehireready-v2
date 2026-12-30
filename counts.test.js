import { test } from "node:test";
import assert from "node:assert/strict";
import { wordCount } from "./counts.js";
test("counts contractions and hyphenated words once, ignores bullet marks", () => {
  assert.equal(wordCount(" • I’m reviewing\n full-time positions. "), 4);
  assert.equal(wordCount("  "), 0);
});
