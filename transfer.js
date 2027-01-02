import { esc } from "./ui.js";
import { basics, schools, work } from "./profile.js";
export function transfer(panel, j, save) {
  const m = j.profile;
  const group = (title, object, fields) =>
    "<details><summary>" +
    esc(title) +
    "</summary>" +
    fields
      .filter(([k]) => object[k])
      .map(
        ([k, label]) =>
          `<div><label>${esc(label)}<textarea readonly rows="${k === "duties" ? 5 : 1}">${esc(object[k])}</textarea></label><button data-copy>Copy ${esc(label)}</button></div>`,
      )
      .join("") +
    "</details>";
  panel.insertAdjacentHTML(
    "beforeend",
    `<h3>Transfer to CalCareers</h3><p>Open the electronic application or your saved template. Paste each answer into its matching field and complete any remaining questions there.</p><a href="https://www.calcareers.ca.gov/" target="_blank" rel="noopener">Open CalCareers ↗</a>` +
      group("Personal details", m, basics) +
      m.education
        .map((r, i) => group("Education " + (i + 1), r, schools))
        .join("") +
      m.experience
        .map((r, i) =>
          group("Employer " + (i + 1) + " · " + (r.company || ""), r, work),
        )
        .join(""),
  );
  panel.querySelectorAll("[data-copy]").forEach(
    (b) =>
      (b.onclick = async () => {
        const field = b.parentElement.querySelector("textarea");
        try {
          await navigator.clipboard.writeText(field.value);
          b.textContent = "Copied";
        } catch {
          field.select();
          b.textContent = "Selected · Copy manually";
        }
      }),
  );
}
