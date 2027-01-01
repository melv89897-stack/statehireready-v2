import { esc } from "./ui.js";

function official(raw, label) {
  try {
    const url = new URL(raw);
    if (url.protocol === "https:" && url.hostname.endsWith(".ca.gov"))
      return `<p><a href="${esc(url.href)}" target="_blank" rel="noopener noreferrer">${label} ↗</a></p>`;
  } catch {}
  return "";
}
const normalize = (s) =>
  String(s || "")
    .replace(/\s+/g, " ")
    .trim();
function excerpt(text, quote) {
  const q = normalize(quote);
  return q.length >= 10 && q.length <= 350 && normalize(text).includes(q)
    ? q
    : "";
}
export function evidence(job, result) {
  const sources = [
    ["Duty statement", job?.duty],
    ["Job posting", job?.requirements],
    ["Additional job materials", job?.extra],
  ].filter(([, s]) => normalize(s));
  const source = sources.find(([, s]) => excerpt(s, result.jobQuote));
  const proof = excerpt(result.draft, result.draftQuote);
  const links =
    [...new Set(job?.dutyLinks || [])]
      .map((u) => official(u, "Open employer’s duty statement"))
      .join("") + official(job?.url, "Open job posting");
  const saved = sources
    .map(
      ([label, s]) =>
        `<details><summary>Read saved ${label.toLowerCase()}</summary><p style="white-space:pre-wrap;max-height:16rem;overflow:auto" tabindex="0">${esc(s)}</p></details>`,
    )
    .join("");
  return `<p><b>${esc([job?.agency, job?.title].filter(Boolean).join(" · ") || "Job requirements")}</b></p>
 ${source ? `<b>${source[0]} asks for</b><p>“${esc(normalize(result.jobQuote))}”</p>` : `<p>${sources.length ? "No exact requirement was matched. Compare the saved wording below." : "Open a job application with a posting for an employer comparison."}</p>`}
 ${proof ? `<b>What your statement shows</b><p>“${esc(proof)}”</p>` : ""}
 ${links}${saved}`;
}
