import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareDrafts } from "./jobDraft.js";
test("Only send permitted, relevant duties and isolate failures", async (t) => {
  const job = {
    policy: "Assistance allowed",
    duty: "Review project invoices.",
    title: "Coordinator",
    profile: {
      experience: [
        { duties: "Checked bills.", supervisor: "Private person" },
        { duties: "Filed records." },
        {},
      ],
    },
  };
  const requests = [];
  t.mock.method(globalThis, "fetch", async (_, opts) => {
    requests.push(JSON.parse(opts.body));
    return requests.length === 1
      ? { ok: true, json: async () => ({ draft: "Reviewed bills." }) }
      : { ok: false };
  });
  const run = (details) =>
    prepareDrafts(
      details,
      () => {},
      () => true,
      () => {},
    );
  await run({ ...job, policy: "Unsure" });
  await run({ ...job, duty: "Do not use AI." });
  await run({ ...job, status: "Submitted" });
  await run({ ...job, duty: "" });
  assert.equal(requests.length, 0);
  await run(job);
  assert.equal(requests.length, 2);
  assert.ok(!JSON.stringify(requests).includes("Private person"));
  assert.equal(
    job.profile.experience[0].dutyGuide.first.draft,
    "Reviewed bills.",
  );
  assert.equal(job.profile.experience[1].duties, "Filed records.");
  assert.deepEqual(job.draftProgress, { total: 2, ready: 1 });
});
