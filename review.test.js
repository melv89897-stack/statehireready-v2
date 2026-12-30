import test from "node:test";
import assert from "node:assert/strict";
import { answerCounts } from "./questionCheck.js";
import { restricted, detect, rank, audit } from "./analysis.js";
import { example } from "./model.js";
test("does not impose arbitrary word limits", () => {
  assert.match(answerCounts("1. one two\n2. three", 1), /1 over limit/);
  assert.doesNotMatch(answerCounts("1. one two\n2. three", null), /over limit/);
});
test("writing prohibition in linked text", () =>
  assert.ok(restricted({ extra: "Artificial intelligence\nis prohibited." })));
test("posting and date detection", () =>
  assert.equal(detect("Final Filing Date: 1/7/2027").date, "2027-01-07"));
test("evidence ordering does not generate claims", () =>
  assert.equal(
    rank({ duty: "invoices" }, "Called clients. Verified invoices."),
    "Verified invoices. Called clients.",
  ));
test("missing document review", () => {
  const s = example();
  assert.ok(
    audit({ ...s.jobs[0], soqNeed: "Required" }, s).some((x) =>
      x.includes("required draft"),
    ),
  );
});
