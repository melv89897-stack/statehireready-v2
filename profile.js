import { formButton } from "./officialForm.js";
import { guidance, choices } from "./jobGuide.js";
import { courses } from "./education.js";
import { restricted } from "./analysis.js";
import { esc, fields, bind, link, icon } from "./ui.js";
import { duration } from "./model.js";
import { coach } from "./coach.js";
export const basics = [
  ["name", "Full name"],
  ["calId", "CalCareer ID"],
  ["street", "Mailing address"],
  ["city", "City"],
  ["county", "County"],
  ["state", "State"],
  ["zip", "ZIP code"],
  ["email", "Email", "email"],
  ["phone", "Phone"],
  ["school", "High school graduate?", ["Yes", "No"]],
  [
    "eligibility",
    "Basis of eligibility",
    [
      "List eligibility",
      "SROA / Surplus",
      "Reinstatement",
      "Lateral transfer",
      "Other",
    ],
  ],
];
export const schools = [
  ["institution", "Institution"],
  ["location", "Location"],
  ["study", "Course of study"],
  ["degree", "Degree earned"],
  ["graduated", "Date awarded (if applicable)", "date"],
  ["units", "Completed units", "number"],
  ["system", "Unit type", ["Semester", "Quarter"]],
  ["courses", "Courses and projects", "area"],
];
export const work = [
  ["company", "Employer"],
  ["title", "Job title"],
  ["from", "Start date", "date"],
  ["to", "End date (blank if current)", "date"],
  ["hours", "Hours per week", "number"],
  ["address", "Employer address"],
  ["supervisor", "Supervisor"],
  ["phone", "Supervisor phone"],
  ["duties", "Duties performed", "area", 1500],
  ["reason", "Reason for leaving", "text", 75],
];
const steps = ["Questions", "Education", "Experience", "Review"];
function summary(obj, defs) {
  return defs
    .filter(([k]) => obj[k])
    .map(([k, l]) => "<p><b>" + l + "</b><br>" + esc(obj[k]) + "</p>")
    .join("");
}
export function profile({ s, main, page, id, save, render }) {
  const job = page === "copy" ? s.jobs[id] : null;
  if (page === "copy" && !job) {
    main.innerHTML = "Job unavailable";
    return;
  }
  const m = job ? job.profile : s.master,
    locked = job?.status === "Submitted",
    step = locked ? 3 : m.step;
  const key = step === 1 ? "education" : "experience",
    defs = step === 1 ? schools : work;
  main.innerHTML =
    (job ? link("job/" + id, "← " + esc(job.title), "text") : "") +
    "<h1>" +
    (job ? "Job application" : "Master application") +
    '</h1><nav class="steps">' +
    steps
      .map(
        (label, i) =>
          '<button data-step="' +
          i +
          '" class="' +
          (step === i ? "selected" : "") +
          '" ' +
          (locked ? "disabled" : "") +
          ">" +
          (i + 1) +
          " " +
          label +
          "</button>",
      )
      .join("") +
    "</nav>";
  if (step === 2) main.innerHTML += guidance(job, id);
  if (step === 3) {
    main.innerHTML +=
      "<section><h2>STD 678 worksheet</h2><p>Review against the official CalCareers form before submitting.</p>" +
      summary(m, basics) +
      m.education.map((x) => "<hr>" + summary(x, schools)).join("") +
      m.experience.map((x) => "<hr>" + summary(x, work)).join("") +
      '<button onclick="window.print()">Print / Save PDF</button></section>';
  } else if (!step)
    main.innerHTML +=
      '<section><h2>About you</h2><p>Check eligibility again for each job. Leave uncertain answers blank.</p><div class="grid">' +
      fields(m, basics) +
      "</div></section>";
  else
    main.innerHTML +=
      m[key]
        .map(
          (r, i) =>
            `<section class="record"><div class="row"><h2>${steps[step]} ${i + 1}</h2><button class="text" data-remove="${i}">Remove</button></div><div class="grid">${fields(r, defs, key + "." + i + ".")}</div><p class="duration"></p></section>`,
        )
        .join("") +
      '<button id="add">+ Add ' +
      (step === 1 ? "school" : "employer") +
      "</button>";
  main.innerHTML +=
    '<div class="actions">' +
    link(job ? "job/" + id : "home", "Save and exit", "text") +
    (step < 3
      ? '<button data-step="' + (step + 1) + '">Continue →</button>'
      : "") +
    "</div>";
  if (step === 1) main.querySelectorAll(".record").forEach(courses);
  const refresh = () =>
    main.querySelectorAll(".record").forEach((el, i) => {
      if (step !== 2) return;
      const r = m.experience[i];
      el.querySelector(".duration").textContent =
        "Time worked · " +
        duration(r.from, r.to || new Date().toISOString().slice(0, 10));
    });
  if (step === 2)
    main.querySelectorAll(".record").forEach((el) => {
      const banner = document.createElement("aside");
      banner.className = "wide applicationContext";
      banner.innerHTML = job
        ? `<small>JOB APPLICATION</small><h3>${esc(job.title || job.classification || "Untitled job")}</h3><p>${esc(job.agency || "Department not entered")} · ${esc(job.code || "Job control number not entered")}</p>Changes here apply only to this job. ${link("job/" + id + "/sources", "View job sources", "text")}`
        : `<small>MASTER APPLICATION</small><h3>Experience for future applications</h3>No job selected. New job copies start with the duties saved here. ${link("new", "Add a job", "text")}`;
      const past = document.createElement("p");
      const update = () => {
        past.textContent =
          "Experience you’re describing · " +
          ["title", "company"]
            .map((key) =>
              el.querySelector('[data-field$=".' + key + '"]').value.trim(),
            )
            .filter(Boolean)
            .join(" at ");
      };
      el.addEventListener("input", update);
      update();
      banner.append(past);
      el.querySelector('[data-field$=".duties"]')
        .closest("label")
        .before(banner);
    });
  if (step === 2 && job)
    main
      .querySelectorAll(".record")
      .forEach((el, i) => choices(el, m.experience[i], job));
  if (step === 3) formButton(main.querySelector("section"), m, job || {});
  if (job && !locked && step === 3) {
    const finish = document.createElement("button");
    finish.textContent = "Finish STD 678 review and return to checklist";
    finish.disabled =
      !m.name?.trim() || !m.experience.some((r) => r.duties?.trim());
    if (finish.disabled)
      finish.insertAdjacentText("afterbegin", "Add name and duties first · ");
    finish.onclick = () => {
      (job.done ??= {}).application = true;
      save();
      location.hash = "job/" + id;
    };
    main.querySelector("section").append(finish);
  }
  bind(m, () => {
    if (job?.done) delete job.done.application;
    save();
    refresh();
  });
  refresh();
  if (step === 2)
    main
      .querySelectorAll(".record")
      .forEach(
        (el, i) =>
          (!job || (!restricted(job) && job.policy === "Assistance allowed")) &&
          coach(el, m.experience[i], save, job),
      );
  main.querySelectorAll("[data-step]").forEach(
    (b) =>
      (b.onclick = () => {
        m.step = +b.dataset.step;
        save();
        render();
      }),
  );
  main.querySelectorAll("[data-remove]").forEach(
    (b) =>
      (b.onclick = () => {
        if (confirm("Remove this record from this copy?")) {
          if (job?.done) delete job.done.application;
          m[key].splice(+b.dataset.remove, 1);
          save();
          render();
        }
      }),
  );
  const add = main.querySelector("#add");
  if (add)
    add.onclick = () => {
      if (job?.done) delete job.done.application;
      m[key].push({});
      save();
      render();
      main.querySelector(".record:last-of-type input").focus();
    };
}
