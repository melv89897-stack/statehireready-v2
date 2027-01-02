import { restricted } from "./analysis.js";
export function postingFor(job) {
  if (
    !job ||
    !(job.duty?.trim() || job.requirements?.trim() || job.extra?.trim())
  )
    return "";
  return [
    "Target job " + (job.title || "") + " " + (job.classification || ""),
    job.duty?.slice(0, 3200),
    job.requirements?.slice(0, 2300),
    job.extra?.slice(0, 900),
  ]
    .filter(Boolean)
    .join("\n");
}
export async function prepareDrafts(job, save, connected, progress) {
  const posting = postingFor(job);
  if (
    !posting ||
    job.policy !== "Assistance allowed" ||
    restricted(job) ||
    job.status === "Submitted"
  )
    return;
  const rows = job.profile.experience.filter(
    (r) =>
      r.duties?.trim() &&
      (!r.dutyGuide?.first ||
        r.dutyGuide.context !== JSON.stringify([r.title || "", posting])),
  );
  if (!rows.length) return;
  job.profile.step = 2;
  job.draftProgress = { total: rows.length, ready: 0 };
  save();
  let done = 0;
  const queue = rows.slice();
  async function worker() {
    while (queue.length && connected()) {
      const row = queue.shift(),
        current = row.duties,
        title = row.title || "";
      const original =
        row.jobOrder?.tailored === current ? row.jobOrder.original : current;
      try {
        const res = await fetch("/api/coach", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Coach": "1" },
          signal: AbortSignal.timeout(42000),
          body: JSON.stringify({
            guided: true,
            interview: "",
            field: "duties",
            mode: "draft",
            title,
            original,
            posting,
            answer: "",
            draft: "",
            history: "[]",
          }),
        });
        if (!res.ok) throw Error();
        const first = await res.json();
        if (!first.draft?.trim() || first.draft.length > 1500) throw Error();
        if (
          !connected() ||
          row.duties !== current ||
          job.status === "Submitted"
        )
          return;
        delete row.draftFailed;
        row.dutyGuide = {
          single: true,
          context: JSON.stringify([title, posting]),
          current,
          original,
          first,
          base: first.draft,
          history: [],
          startNote: first.originalNote,
          shortNote: [first.feedback, first.gap].filter(Boolean).join(" "),
        };
        job.draftProgress.ready++;
      } catch {
        if (!connected()) return;
        row.draftFailed = true;
      }
      save();
      progress(++done, rows.length);
    }
  }
  await Promise.all([worker(), worker()]);
}
