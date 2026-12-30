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
const load = () =>
  JSON.parse(localStorage.getItem("shr-1-" + mode)) ||
  (mode === "demo" ? example() : blank());
let s = load();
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
    (mode === "demo" ? "Demo · Use my workspace" : "My workspace · View demo") +
    "</button></div>";
  header.querySelector("button").onclick = () => {
    mode = mode === "demo" ? "personal" : "demo";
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
  icons();
  scrollTo(0, 0);
}
window.onhashchange = render;
render();
