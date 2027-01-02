import test from "node:test";
import assert from "node:assert/strict";
import { overview, requirements } from "./postingReview.js";
import { fill678 } from "./officialForm.js";
import { readFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { example } from "./model.js";
test("Distinguish requested documents, screening and pay ranges", () => {
  const j = {
    requirements:
      "$4,935.00 - $8,740.00 per Month\n$4,935.00 - $6,614.00\nA\nResume is optional.\nLive Scan is required.\nA supplemental questionnaire is required.\nIf using education, transcripts are required.",
    duty: "Resolve client requests and troubleshoot printers.",
  };
  const status = Object.fromEntries(
    requirements(j).map((x) => [x.key, x.status]),
  );
  assert.equal(status.prints, "Required");
  assert.equal(status.transcripts, "Conditional");
  assert.equal(status.supplement, "Required");
  assert.match(status.resume, /Optional/);
  assert.equal(status.soq, "Check source");
  assert.match(overview(j).ranges[1], /Range A/);
  assert.equal(overview(j).tasks[0], j.duty);
});
test("Official PDF contains job copy details and stays editable", async () => {
  const m = example().master;
  const { bytes, warnings } = await fill678(readFileSync("std678.pdf"), m, {
    code: "JC-123456",
    title: "Coordinator",
  });
  assert.deepEqual(warnings, []);
  const form = (await PDFDocument.load(bytes)).getForm();
  assert.equal(form.getTextField("txtFirstName").getText(), "Jordan");
  assert.equal(
    form.getTextField("txtDuties1").getText(),
    m.experience[0].duties,
  );
  assert.match(form.getTextField("txtExamTitle").getText(), /JC-123456/);
});
