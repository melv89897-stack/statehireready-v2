import { formButton } from "./officialForm.js";
import { transfer } from "./transfer.js";
import { requirements, overview } from "./postingReview.js";
import { esc, link } from "./ui.js";
const norm = (x) => (x || "").trim().toLowerCase();
export function summary(j) {
  const { ranges, start, tasks, org } = overview(j);
  return `<h2>${esc(j.title || "Job overview")}</h2><p>${esc([j.agency, j.code, j.date && "File by " + j.date].filter(Boolean).join(" · "))}</p>
 <div class="grid"><div><h3>Classification and pay</h3><b>${esc(j.classification || "Verify classification")}</b><p>${ranges.map(esc).join("<br>") || "No pay range detected. Check the posting."}</p>
 ${start ? "<p>" + esc(start) + "</p>" : ""}<small>Experience may affect which range applies. Confirm placement with the department before relying on a starting salary.</small></div>
 <div><h3>About the employer</h3>${esc(org || j.agency || "Check department information.")}${j.employerInfo ? "<p>" + esc(j.employerInfo) + "</p>" : ""}${/^https:\/\/[\w.-]+\.ca\.gov\//i.test(j.employerUrl || "") ? '<p><a target="_blank" rel="noopener" href="' + esc(j.employerUrl) + '">Department website ↗</a></p>' : ""}</div></div>
 <h3>Where you’ll work</h3>${esc(environment(j))}<h3>A day on the job</h3><small>Excerpts from the job description and duty statement</small>${tasks.map((x) => "<p>" + esc(x.slice(0, 390)) + (x.length > 390 ? "…" : "") + "</p>").join("") || "<p>Add the full description or duty statement to see tasks.</p>"}`;
}
export function checklist(root, j, s, id, save) {
  const locked = j.status === "Submitted";
  const exams = s.exams.filter(
    (x) => norm(x.title) && norm(x.title) === norm(j.classification),
  );
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Los_Angeles",
  });
  const active = exams.some(
    (x) => x.start && x.start <= today && x.end >= today,
  );
  const examDone = exams.some((x) => x.completed && x.completed <= today);
  const entries = requirements(j);
  if (j.other)
    entries.push({
      key: "custom",
      label: j.other,
      status: "Check instructions",
      hits: [],
    });
  root.innerHTML =
    summary(j) +
    (j.unread?.length
      ? "<p><b>Check unread links</b> · " +
        esc(j.unread.join(", ")) +
        " " +
        link("job/" + id + "/sources", "Review job sources", "text") +
        "</p>"
      : "") +
    "<h2>Job checklist</h2><p>Check each item when finished. Review possible matches against the sources. A missing match may still be required.</p><strong data-progress></strong>" +
    entries
      .map(({ key, label, status, hits }) => {
        const automatic =
          (key === "exam" && examDone) || (key === "eligibility" && active);
        const route = {
          application: "copy/" + id,
          exam: "exams/" + id,
          eligibility: "exams/" + id,
          soq: "job/" + id + "/soq",
          resume: "job/" + id + "/resume",
          supplement: "job/" + id + "/supplement",
          letter: "job/" + id + "/letter",
        }[key];
        const done = automatic || j.done?.[key];
        return `<div class="jobCheck"><div class="row"><label><input type="checkbox" data-task="${key}" ${done ? "checked" : ""} ${locked || automatic ? "disabled" : ""}> ${esc(label)}</label><small>${automatic ? (key === "exam" ? "Exam recorded" : "Active dates recorded") : esc(status)}</small>${route ? link(route, "Open →", "text") : ""}</div>${
          hits.length
            ? `<details><summary>See source wording</summary>${hits
                .slice(0, 6)
                .map(
                  (h) => "<p><b>" + h.name + "</b> · " + esc(h.line) + "</p>",
                )
                .join("")}</details>`
            : ""
        } </div>`;
      })
      .join("");
  const progress = () => {
    const remaining = entries
      .filter((x) => x.status === "Required" || x.key === "application")
      .filter(
        (x) => !root.querySelector('[data-task="' + x.key + '"]').checked,
      );
    root.querySelector("[data-progress]").textContent =
      root.querySelectorAll("[data-task]:checked").length +
      " items checked · " +
      (remaining.length
        ? "Still to finish or verify — " +
          remaining.map((x) => x.label).join(", ")
        : "Application and known required items checked. Verify conditional items and attachments.");
  };
  root.onchange = (e) => {
    const key = e.target.dataset.task;
    if (!key || locked) return;
    (j.done ??= {})[key] = e.target.checked;
    save();
    progress();
  };
  delivery(root, j, save);
  formButton(root, j.profile, j);
  progress();
}

function delivery(root, j, save) {
  const lines = (j.requirements || "")
    .split(/\n+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const methods = [
    ["Online", /electronic(ally)? through|submit.*online|apply online/i],
    [
      "Mail",
      /address for mailing|mailing address|mail applications|postmarked/i,
    ],
    ["Hand delivery", /drop[- ]?off|hand deliver|in person/i],
  ];
  const panel = document.createElement("div");
  root.append(panel);
  function show() {
    const method = methods.find((x) => x[0] === j.delivery);
    const at = method
      ? lines.findIndex(
          (x) => method[1].test(x) && /address for|mailing address/i.test(x),
        )
      : -1;
    const evidence = method
      ? lines.filter((x) => method[1].test(x)).slice(0, 3)
      : [];
    const address = at < 0 ? [] : lines.slice(at + 1, at + 12);
    const end = address.findIndex((x) =>
      /^address for|^required application|^desirable|^special requirements/i.test(
        x,
      ),
    );
    panel.innerHTML = `<h2>How will you submit?</h2><label>Delivery method<select ${j.status === "Submitted" ? "disabled" : ""}><option value="">Choose a method</option>${methods.map(([name]) => "<option " + (j.delivery === name ? "selected" : "") + ">" + name + "</option>").join("")}</select></label>
 ${
   method
     ? `<p><b>${esc(j.date || "Check filing deadline")}</b> · ${j.delivery === "Online" ? "Review your CalCareers application, attach final documents and save the submission confirmation." : "Print the completed STD 678, check the signature and date, and include required attachments. " + (j.delivery === "Mail" ? "Verify postmark or receipt rules and keep proof of mailing." : "Verify office hours and the drop-off cutoff. Ask for a receipt.")}</p>
 ${evidence.length ? "<b>Posting instructions</b><p>" + evidence.map(esc).join("<br>") + "</p>" : "<p>This method was not confirmed in the posting. Verify before using it.</p>"}${
   method[0] !== "Online"
     ? "<p>" +
       (address.length
         ? address
             .slice(0, end < 0 ? 9 : end)
             .map(esc)
             .join("<br>")
         : "Check the address in the original posting.") +
       "</p>"
     : ""
 }`
     : ""
 }`;
    if (j.delivery === "Online") transfer(panel, j, save);
    if (method) {
      const files = requirements(j).filter(
        (x) =>
          [
            "soq",
            "letter",
            "resume",
            "transcripts",
            "supplement",
            "other",
            "license",
          ].includes(x.key) &&
          x.status !== "Not requested" &&
          (x.hits.length || j[x.key + "Need"] || j[x.key]),
      );
      panel.insertAdjacentHTML(
        "beforeend",
        "<h3>" +
          (j.delivery === "Online"
            ? "Files to check for upload"
            : "Attachments to check for printing") +
          "</h3>" +
          files
            .map(
              (x) =>
                '<label><input type="checkbox" data-task="' +
                j.delivery +
                x.key +
                '" ' +
                (j.status === "Submitted" ? "disabled " : "") +
                (j.done?.[j.delivery + x.key] ? "checked" : "") +
                "> " +
                esc(x.label) +
                " · " +
                esc(x.status) +
                "</label>",
            )
            .join("") +
          "<p>Verify every attachment against the original instructions. Check only after uploading or enclosing the file.</p>",
      );
    }
    panel.querySelector("select").onchange = (e) => {
      j.delivery = e.target.value;
      save();
      show();
      root.querySelector("[data-progress]").textContent =
        root.querySelectorAll("[data-task]:checked").length + " items checked";
    };
  }
  show();
}

function environment(j) {
  const text = j.requirements || "";
  const parts = ["Work Location", "Telework", "Job Type", "Facility"]
    .map((k) => {
      const v = text.match(new RegExp(k + ":\\s*([^\\n]+)", "i"))?.[1];
      return v ? k + " · " + v : "";
    })
    .filter(Boolean);
  const conditions = text.match(/Working Conditions\s*([^\n]{25,})/i)?.[1];
  return (
    [...parts, conditions?.slice(0, 320)].filter(Boolean).join(" • ") ||
    "Work setting not detected. Check location, schedule and telework with the department."
  );
}
