import { home } from "./dashboard.js";
import { profile } from "./profile.js";
import { jobs } from "./jobs.js";
import { resume } from "./resume.js";
import { exams } from "./exams.js";
import { example, blank } from "./model.js";
import { icon, icons, link } from "./ui.js";
const header = document.querySelector("header"),
  main = document.querySelector("main"),
  footer = document.querySelector("footer");
let mode = localStorage.getItem("shr-mode") || "demo";
function startClean() {
  if (mode !== "clean") localStorage.setItem("shr-return", mode);
  mode = "clean";
  localStorage.setItem("shr-mode", mode);
  if (!localStorage.getItem("shr-1-clean")) {
    const fresh = blank();
    fresh.master.step = 2;
    fresh.master.experience.push({});
    localStorage.setItem("shr-1-clean", JSON.stringify(fresh));
  }
}
if (location.hash === "#clean") {
  startClean();
  history.replaceState(null, "", "#master");
}
const load = () =>
  JSON.parse(localStorage.getItem("shr-1-" + mode)) ||
  (mode === "demo" ? example() : blank());
function freshDuties() {
  if (mode !== "duties") {
    const draft = blank();
    draft.master = structuredClone(load().master);
    draft.master.step = 2;
    if (!draft.master.experience.length) draft.master.experience.push({});
    for (const row of draft.master.experience) {
      row.duties = "";
      delete row.dutyGuide;
      delete row.jobOrder;
    }
    if (!localStorage.getItem("shr-1-duties"))
      localStorage.setItem("shr-1-duties", JSON.stringify(draft));
    localStorage.setItem("shr-before-duties", mode);
    mode = "duties";
    localStorage.setItem("shr-mode", mode);
  }
  history.replaceState(null, "", "#master");
}
if (location.hash === "#fresh-duties") freshDuties();
let s = load();
if (mode === "duties" && location.hash === "#master") s.master.step = 2;
function save() {
  try {
    localStorage.setItem("shr-1-" + mode, JSON.stringify(s));
  } catch {
    alert("Browser storage unavailable. Your changes have not been saved.");
    throw Error("Storage failed");
  }
}
const go = (p) => (location.hash = p);
const pages = {
  home: () => (main.innerHTML = home(s)),
  jobs,
  new: jobs,
  job: jobs,
  master: profile,
  copy: profile,
  resume,
  exams,
  search: () =>
    (main.innerHTML =
      '<h1>Find a state job</h1><section><h2>Start on CalCareers</h2><p>Open the official search in a new tab. Bring the job title, JC number and posting text back here to start a separate application.</p><div class="actions"><a target="_blank" rel="noopener" class="btn" href="https://calcareers.ca.gov/CalHRPublic/Search/JobSearchResults.aspx">Search CalCareers ↗</a>' +
      link("new", "Add a job") +
      "</div></section>"),
};
function render() {
  const [page, id] = location.hash.slice(1).split("/");
  const active =
    { copy: "jobs", job: "jobs", new: "jobs" }[page] || page || "home";
  header.innerHTML =
    '<div class="bar">' +
    link(
      "home",
      "<em>" + icon("check") + "</em>StateHire<span>Ready</span>",
      "logo",
    ) +
    "<nav>" +
    Object.entries({
      home: "Home",
      master: "Master application",
      jobs: "My jobs",
      resume: "Résumé",
      exams: "Eligibility",
    })
      .map(([p, t]) => link(p, t, active === p ? "current" : ""))
      .join("") +
    '</nav><button class="switch">' +
    (mode === "duties"
      ? "New duties · Return to previous workspace"
      : mode === "clean"
        ? "Clean application · Return to saved workspace"
        : mode === "demo"
          ? "Demo · Use my workspace"
          : "My workspace · View demo") +
    "</button></div>";
  header.querySelector("button").onclick = () => {
    mode =
      mode === "duties"
        ? localStorage.getItem("shr-before-duties") || "personal"
        : mode === "clean"
          ? localStorage.getItem("shr-return") || "personal"
          : mode === "demo"
            ? "personal"
            : "demo";
    localStorage.setItem("shr-mode", mode);
    s = load();
    go("home");
    render();
  };
  footer.innerHTML =
    icon("shield-check") +
    " " +
    (mode === "demo" ? "Fictional demo · " : "") +
    "Saved in this browser only. Use a private device. Independent of CalCareers.";
  const fn = Object.hasOwn(pages, page) ? pages[page] : pages.home;
  fn({ main, page, id, s, render, save, go });
  if (page === "master" && mode !== "duties") {
    const b = document.createElement("button");
    b.textContent = localStorage.getItem("shr-1-duties")
      ? "Resume new duties"
      : "Start with blank duties";
    b.onclick = () => {
      freshDuties();
      s = load();
      s.master.step = 2;
      render();
    };
    main.querySelector("h1").after(b);
  }
  if (page === "master" && mode !== "clean" && mode !== "duties") {
    const button = document.createElement("button");
    button.className = "text";
    button.textContent = localStorage.getItem("shr-1-clean")
      ? "Resume clean application"
      : "Start a clean application";
    main.querySelector("h1").after(button);
    button.onclick = () => {
      startClean();
      s = load();
      render();
    };
  }
  icons();
  scrollTo(0, 0);
}
window.onhashchange = render;
render();
