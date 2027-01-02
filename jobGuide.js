import { esc, link } from "./ui.js";
import { matches, restricted } from "./analysis.js";

export function guidance(j, id) {
  const general = `<aside class="card"><h3>California application guidance</h3>
<p><a href="https://calcareers.ca.gov/pdf/std678.pdf" target="_blank" rel="noopener">STD 678</a> asks for dates, hours per week and duties for each employer. Describe your part in the work. For example, name the records you maintained and how you checked them.</p>
<p><a href="https://calhr.ca.gov/wp-content/uploads/sites/361/2026/07/Hiring-Guide-Final-for-Statewide-Distribution.pdf" target="_blank" rel="noopener">CalHR hiring guide, section II</a> gives examples such as relevant experience, tools and results. Show what you used and what you produced. Each department chooses its criteria.</p>
<p><a href="https://hrmanual.calhr.ca.gov/Home/ManualItem/1/3004" target="_blank" rel="noopener">Statement of Qualifications</a> instructions can affect eligibility for consideration. Check each question, page limit and formatting rule.</p></aside>`;
  if (!j) return general;
  const lines = [
    ["Duty statement", j.duty],
    ["Posting", j.requirements],
    ["Additional material", j.extra],
  ].flatMap(([name, t]) =>
    (t || "")
      .split(/\n|(?<=[.!?])\s+/)
      .map((x) => [name, x.trim()])
      .filter(([, x]) => x),
  );
  const groups = [
    ["Duties and workload", /\d+\s*%|essential functions|responsibilities/i],
    ["Minimum qualifications", /minimum qualifications|years? of experience/i],
    [
      "Preferred experience",
      /desirable qualifications|preferred|experience with/i,
    ],
    [
      "Application instructions",
      /statement of qualifications|\bSOQ\b|résumé|resume|transcript|supplemental/i,
    ],
  ];
  return `<section><div class="grid"><div><h3>What this job asks for</h3><b>${esc(j.title)}</b>${groups
    .map(([title, re], i) => {
      let k = lines.findIndex(([, x]) => re.test(x));
      if (k < 0 && !i)
        k = lines.findIndex(([name]) => name === "Duty statement");
      if (k < 0) return "<p><b>" + title + "</b> · Check the full posting</p>";
      const [name, x] = lines[k];
      const quote =
        x.length < 55 && lines[k + 1]?.[0] === name
          ? x + " " + lines[k + 1][1]
          : x;
      return (
        "<p><b>" +
        title +
        "</b><br>" +
        esc(quote.slice(0, 240)) +
        (quote.length > 240 ? "…" : "") +
        "<br><small>" +
        name +
        "</small></p>"
      );
    })
    .join(
      "",
    )}<p>Duty percentages describe time spent on work. Hiring scores are unknown.</p>${link("job/" + id + "/sources", "Read job sources", "text")}</div>${general}</div></section>`;
}
export function choices(el, r, j) {
  if (
    r.dutyGuide?.first ||
    !r.jobOrder ||
    restricted(j) ||
    j.policy !== "Assistance allowed"
  )
    return;
  const field = el.querySelector('[data-field$=".duties"]');
  const { original, tailored } = r.jobOrder;
  const note = document.createElement("div");
  note.className = "wide";
  field.closest("label").before(note);
  const terms = matches(j, tailored.split(/(?<=[.!?])\s+/)[0]);
  note.innerHTML = `<details open><summary>How your duties fit this job</summary><p>${original === tailored ? "Your master order was kept. No stronger opening was found using shared terms." : "The job version leads with " + esc(terms.join(", ") || "related work") + " because those terms appear in the job materials. Only the order changed."} Your master stays unchanged.</p><details><summary>Compare both versions</summary><p><b>Master when copied</b><br>${esc(original)}</p><p><b>Job version</b><br>${esc(tailored)}</p></details><div class="actions"><button>Use job version</button><button>Use master version</button><button>Edit duties</button></div><small role="status"></small></details>`;
  const [job, master, edit] = note.querySelectorAll("button");
  function update() {
    job.disabled = field.value === tailored;
    master.disabled = field.value === original;
    note.querySelector("small").textContent =
      job.disabled && master.disabled
        ? "Both versions match."
        : job.disabled
          ? "Job version in this application."
          : master.disabled
            ? "Master version in this application."
            : "Your edits are in this application.";
  }
  function apply(text) {
    field.value = text;
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }
  job.onclick = () => apply(tailored);
  master.onclick = () => apply(original);
  edit.onclick = () => field.focus();
  field.addEventListener("input", update);
  update();
}
