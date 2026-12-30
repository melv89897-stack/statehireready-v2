import coast from "./coast.svg";
import { esc, icon, link } from "./ui.js";
import { rows } from "./jobs.js";
export function home(s) {
  const m = s.master,
    step = m.step,
    started = m.name || step;
  const actions = [
    ["resume", "file-text", "Build a résumé", "Write or use your profile"],
    ["new", "briefcase-business", "Add a job", "Start a tailored copy"],
    ["exams", "graduation-cap", "Track eligibility", "Record your exam dates"],
    ["search", "search", "Find state jobs", "Explore CalCareers"],
  ];
  return `<div class="row"><h1>${m.name ? "Welcome back, " + esc(m.name.split(" ")[0]) : "Your application workspace"}</h1>${link("new", icon("plus") + " Add job")}</div>
 <section class="hero">${coast}<div class="content"><b class="cap">${icon("clipboard-list")} MASTER APPLICATION &nbsp; / &nbsp; STD 678</b><h2>${["Build your master application", "Add your education", "Review your work history", "Review your application"][step]}</h2>
 <div>${started ? "Step " + (step + 1) + " of 4 &nbsp; · &nbsp; " + ["Questions", "Education", "Experience", "Review"][step] : "Save your information once and reuse it for every job."}</div>
 <div class="progress">${[0, 1, 2, 3].map((n) => '<i class="' + (n < step ? "done" : n === step ? "now" : "") + '"></i>').join("")}</div>
 ${link("master", (started ? "Continue application" : "Get started") + icon("arrow-right"), "btn light")}</div></section>
 <h2>Quick actions</h2><div class="cards">${actions.map(([route, i, title, sub]) => link(route === "search" ? "search" : route, `<div class="row"><em>${icon(i)}</em>${icon(route === "search" ? "arrow-up-right" : "arrow-right")}</div><strong>${title}</strong><small>${sub}</small>`, "card")).join("")}</div>
 <div class="row"><h2>My jobs</h2>${link("jobs", "View all " + icon("arrow-right"), "text")}</div>${rows(s.jobs).split("<!--end-->").slice(0, 3).join("")}`;
}
