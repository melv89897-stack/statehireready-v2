import { test } from "node:test";
import assert from "node:assert/strict";
import { example, copyJob, duration } from "./model.js";
test("A master and two drafts keep independent records after reload", () => {
  const s = example();
  s.jobs.push(copyJob(s.master, { title: "Second" }));
  s.jobs[0].profile.experience[0].company = "Job one";
  s.master.education[0].courses = "Updated master";
  const restored = JSON.parse(JSON.stringify(s));
  assert.equal(restored.master.experience[0].company, "Example Construction");
  assert.equal(
    restored.jobs[1].profile.experience[0].company,
    "Example Construction",
  );
  assert.equal(restored.jobs[0].profile.experience[0].company, "Job one");
  assert.equal(
    restored.jobs[1].profile.education[0].courses,
    "Finance, business communication",
  );
});
test("counts full months", () =>
  assert.equal(duration("2000-01-09", "2003-04-04"), "3 yr 2 mo"));

test("Job ordering stays in permitted copies only", () => {
  const master = {experience:[{duties:"Answered calls. Reviewed invoices in Excel."}]};
  const job = {policy:"Assistance allowed", duty:"Review invoices in Excel."};
  const row = copyJob(master,job).profile.experience[0];
  assert.equal(row.duties,"Reviewed invoices in Excel. Answered calls.");
  assert.equal(row.jobOrder.original,master.experience[0].duties);
  job.extra="Do not use AI.";
  assert.deepEqual(copyJob(master,job).profile,master);
});
