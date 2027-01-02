import { checklist } from "./jobChecklist.js";
import { esc, icon, link, fields, bind } from "./ui.js";
import { copyJob } from "./model.js";
export function rows(jobs) {
  return (
    jobs
      .map(
        (j, i) =>
          link(
            "job/" + i,
            `<div><strong>${esc(j.title)}</strong><small>${esc(j.code)} · ${esc(j.agency)}</small></div><span>${esc(j.date)}</span><b class="pill">${esc(j.status)}</b>${icon("chevron-right")}`,
            "job card",
          ) + "<!--end-->",
      )
      .join("") ||
    "<section>Save a job to create your first independent copy.</section>"
  );
}
import { intake, docs } from "./intake.js";
import { compare } from "./compare.js";
import { writing } from "./writing.js";
import { audit, restricted, clues, sources } from "./analysis.js";
export function jobs(ctx) {
  const { s, main, page, id, save, go, render } = ctx;
  if (page === "jobs") {
    main.innerHTML =
      '<div class="row"><h1>My jobs</h1>' +
      link("new", "+ Add job") +
      "</div>" +
      rows(s.jobs);
    return;
  }
  if (page === "new") return intake({ ...ctx, j: {}, fresh: true });
  if (!/^\d+$/.test(id) || !s.jobs[id]) return go("jobs");
  const j = s.jobs[id],
    route = "job/" + id,
    tab = location.hash.split("/")[2],
    locked = j.status === "Submitted";
  ctx.j = j;
  if (tab === "sources" && !locked) return intake(ctx);
  if (tab === "match") return compare(ctx);
  if (Object.hasOwn(docs, tab)) return writing(ctx, tab);
  const issues = audit(j, s);
  if (tab === "review" || tab === "sources") {
    main.innerHTML =
      link(route, "← Application dashboard", "text") +
      "<h1>Final review</h1><section id=jobReview></section><section><h2>Items to check</h2>" +
      issues.map((x) => "<p>• " + esc(x) + "</p>").join("") +
      "<p>Check all attachments, eligibility, AI rules and deadlines against the official posting. Run Check PDF in each editor after changes. Verify the final STD 678 in CalCareers.</p><details><summary>Source text</summary><p>" +
      esc(sources(j)) +
      '</p></details><div class="actions"><a class="btn" href="https://calcareers.ca.gov/" target="_blank" rel="noopener">Go to CalCareers ↗</a><button id="mark">' +
      (locked ? "Reopen a copy" : "Record submission") +
      "</button></div></section>";
    checklist(main.querySelector("#jobReview"), j, s, id, save);
    main.querySelector("#mark").onclick = () => {
      if (locked) {
        const draft = structuredClone(j);
        draft.status = "In progress";
        s.jobs.unshift(draft);
        save();
        go("job/0");
        return;
      }
      if (
        confirm(
          "Already submitted online, by mail or in person? This records your confirmation here and locks this copy.",
        )
      ) {
        j.status = "Submitted";
        save();
        go(route);
      }
    };
    return;
  }
  const task = (target, i, name, note, action) =>
    link(
      target,
      "<em>" +
        icon(i) +
        "</em><div><strong>" +
        esc(name) +
        "</strong><small>" +
        esc(note) +
        "</small></div><span>" +
        action +
        " →</span>",
      "job card",
    );
  main.innerHTML =
    link("jobs", "← My jobs", "text") +
    '<div class="row"><h1>' +
    esc(j.title) +
    '</h1><b class="pill">' +
    esc(j.status) +
    "</b></div><p>" +
    esc(
      [j.agency, j.code, j.classification, j.date && "File by " + j.date]
        .filter(Boolean)
        .join(" · "),
    ) +
    "</p><aside><strong>" +
    (locked ? "Submitted copy" : "Your application checklist") +
    "</strong><p>" +
    (locked
      ? "This record is locked. Open Final review to make another copy."
      : "Start with the posting and linked instructions. Each document stays with this job.") +
    "</p></aside><section id=jobReview></section>" +
    (!locked &&
    j.draftProgress &&
    j.policy === "Assistance allowed" &&
    !restricted(j)
      ? "<section><h2>Job-specific duties</h2><p>" +
        j.draftProgress.ready +
        " of " +
        j.draftProgress.total +
        " drafts prepared when saved. " +
        (j.draftProgress.ready < j.draftProgress.total
          ? "For missing drafts, use Show me what to change under Experience. "
          : "") +
        "Review or edit your drafts without an interview.</p>" +
        link("copy/" + id, "Review duties") +
        "</section>"
      : "") +
    "<h2>Prepare</h2>" +
    task(
      route + "/sources",
      "files",
      "Job sources and requirements",
      j.duty
        ? "Check extracted details and links"
        : "Add the full posting, duty statement and linked questions",
      "Review",
    ) +
    task(
      route + "/match",
      "search",
      "Job match review",
      "Compare each employer and your education with the posting",
      "Compare",
    ) +
    task(
      "exams",
      "graduation-cap",
      "Eligibility",
      "Review exam dates and minimum qualifications",
      "Check",
    ) +
    "<h2>Application documents</h2>" +
    task(
      "copy/" + id,
      "clipboard-list",
      "STD 678 worksheet",
      "Separate copy of your master information",
      locked ? "View application" : "Edit application",
    ) +
    Object.entries(docs)
      .filter(([k]) => j[k + "Need"] !== "Not requested" || j[k])
      .map(([k, l]) =>
        task(
          route + "/" + k,
          "file-text",
          l,
          (j[k + "Need"] || "Verify requirement") +
            " · " +
            (j[k] ? "Draft saved" : "No draft"),
          j[k] ? "View" : "Start",
        ),
      )
      .join("") +
    (j.other ? "<p>Other attachments · " + esc(j.other) + "</p>" : "") +
    "<h2>Finish</h2>" +
    task(
      route + "/review",
      "shield-check",
      "Final review",
      issues.length + " reminders · verify original documents",
      "Review",
    );
  checklist(main.querySelector("#jobReview"), j, s, id, save);
}
