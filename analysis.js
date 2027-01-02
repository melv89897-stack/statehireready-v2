import { missingAnswers } from "./questionCheck.js";
import { answerCounts } from "./questionCheck.js";
import { wordCount } from "./counts.js";
export const sources = (j) =>
  [j.requirements, j.duty, j.extra, j.soqInstructions, j.supplementInstructions]
    .filter(Boolean)
    .join("\n");
export function detect(t) {
  t = t
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)
    .join("\n");
  const d = t.match(
    /(?:final filing date|filing deadline)\s*:?\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/i,
  );
  const jc = t.match(
    /\b(?:job control(?: number)?|job code|JC)\s*[:#–—-]?\s*(?:JC\s*[-–—]?\s*)?(\d{5,7})\b/i,
  );
  const prev = jc && t.slice(0, jc.index).trim().split("\n").at(-1);
  return {
    title:
      t.match(/working title\s*:\s*([^\n]+)/i)?.[1] ||
      t.match(/job (?:posting|title):\s*([^\n]+)/i)?.[1] ||
      t.match(/JC[- ]*\d+\s*[-–]\s*([^\n]+)/i)?.[1],
    code: jc && "JC-" + jc[1],
    agency:
      t.match(
        /^(?:hiring )?(?:department(?: name)?|agency)\s*:\s*([^\n]+)/im,
      )?.[1] ||
      t.match(/^(?:California )?Department of [^\n]+/im)?.[0] ||
      (prev && !/:|job control|job posting|job code/i.test(prev)
        ? prev
        : undefined),
    classification:
      t.match(/classification:\s*([^\n]+)/i)?.[1] ||
      t
        .match(/classification:\s*([^\n]+)|\b(ANALYST II?)\b/i)
        ?.slice(1)
        .find(Boolean),
    date: d && [d[3], d[1].padStart(2, "0"), d[2].padStart(2, "0")].join("-"),
  };
}
export function clues(t) {
  return [
    ...new Set(
      t
        .split(/\n|(?<=\.)\s+(?=[A-Z])/)
        .map((x) => x.trim())
        .filter((x) =>
          /\b(soq|supplemental|statement of qualifications|resume|transcript|background|fingerprint|font|arial|margin|spacing|spaced|pages?|words?|characters?|artificial intelligence|AI|header|numbered|filename|upper.right|minimum qualifications)\b|résumé|^\d+[.)]|\d+%|\?$|\.pdf/i.test(
            x,
          ),
        ),
    ),
  ];
}
export const restricted = (j) =>
  j.policy === "Independent work only" ||
  /(?:no |without |prohibit|disqualif|not (?:use|allowed|permitted)|forbid|must not|may not).{0,100}(?:\bAI\b|artificial intelligence|chatgpt)|(?:\bAI\b|artificial intelligence|chatgpt).{0,120}(?:prohibit|not (?:allowed|permitted)|disqualif|forbid)/i.test(
    sources(j).replace(/\s+/g, " "),
  );
const skills = [
  "contracts?",
  "invoices?",
  "procurement",
  "purchasing",
  "financial",
  "budgets?",
  "reports?",
  "Excel",
  "research",
  "policy",
  "policies",
  "vendors?",
  "compliance",
  "customer service",
  "training",
  "data analysis",
  "real estate",
  "leasing",
  "housing",
  "reconciliation",
  "records?",
  "testing",
  "inventory",
  "communication",
  "presentations?",
  "supervis\\w+",
];
export const matches = (j, text = sources(j)) =>
  skills.flatMap((s) => {
    const re = new RegExp("\\b" + s + "\\b", "i");
    return re.test(sources(j)) && re.test(text)
      ? [sources(j).match(re)[0]]
      : [];
  });
export function rank(j, text = "") {
  return text
    .split(/(?<=[.!?])\s+/)
    .sort((a, b) => matches(j, b).length - matches(j, a).length)
    .join(" ");
}
export const month = (d) => (d ? d.slice(5, 7) + "/" + d.slice(0, 4) : "");
export function makeResume(j) {
  const m = j.profile;
  return [
    m.name,
    [m.email, m.phone].filter(Boolean).join(" • "),
    "",
    "EXPERIENCE",
    ...m.experience
      .slice()
      .sort((a, b) => (b.from || "").localeCompare(a.from || ""))
      .flatMap((r) => [
        [r.title, r.company].filter(Boolean).join(" — "),
        r.from ? month(r.from) + " – " + (month(r.to) || "Present") : "",
        rank(j, r.duties),
        "",
      ]),
    "EDUCATION",
    ...m.education.map((r) =>
      [r.degree, r.study, r.institution, r.graduated, r.courses]
        .filter(Boolean)
        .join(" • "),
    ),
  ].join("\n");
}
export function audit(j, s) {
  const issues = [],
    m = j.profile,
    t = sources(j),
    now = new Date().toLocaleDateString("sv-SE", {
      timeZone: "America/Los_Angeles",
    });
  if (!j.date || j.date < now)
    issues.push("Check filing deadline — missing or passed.");
  if (!j.code || !j.requirements || !j.duty)
    issues.push("Confirm job number, full posting and duty statement.");
  if (!j.policy || j.policy === "Unsure")
    issues.push("Verify employer writing rules before drafting.");
  if (restricted(j))
    issues.push(
      "Possible writing restriction. Review employer wording and work independently.",
    );
  if (
    !s.exams.some(
      (x) =>
        x.title &&
        x.title.toLowerCase() === j.classification?.toLowerCase() &&
        x.start &&
        x.start <= now &&
        x.end >= now,
    )
  )
    issues.push("Confirm eligibility route and dates for this classification.");
  if (!m.name || !m.email || !m.phone)
    issues.push("Check missing contact details.");
  if (!m.experience.length) issues.push("No employment records in this copy.");
  const records = m.experience
    .slice()
    .sort((a, b) => (a.from || "").localeCompare(b.from || ""));
  records.forEach((r, i) => {
    const label = r.company || "Employer " + (i + 1),
      prev = records[i - 1];
    if (
      !r.from ||
      r.from > now ||
      (r.to && r.to < r.from) ||
      !(r.hours > 0 && r.hours <= 168) ||
      !r.duties
    )
      issues.push(label + " — check dates, hours and duties.");
    if (!r.to) issues.push(label + " — confirm current employment.");
    if (prev && r.from)
      issues.push(
        label +
          ((prev.to || now) >= r.from
            ? " — dates overlap. Confirm concurrent roles."
            : " — check interval since " +
              (prev.company || "previous job") +
              " ended."),
      );
    if (
      j.resume &&
      r.from &&
      (!j.resume.includes(month(r.from)) ||
        (r.to && !j.resume.includes(month(r.to))))
    )
      issues.push(label + " — confirm résumé dates against this copy.");
  });
  for (const r of m.education)
    if (!r.graduated || r.graduated > now || !j.resume?.includes(r.institution))
      issues.push(
        (r.institution || "School") +
          " — review graduation date and résumé against transcript.",
      );
  for (const key of ["resume", "supplement", "soq", "letter"]) {
    const v = j[key] || "";
    if (!v.trim() && j[key + "Need"] === "Required")
      issues.push(key + " — required draft missing.");
    if (j[key + "Words"] > 0 && wordCount(v) > j[key + "Words"])
      issues.push(key + " — exceeds word limit.");
    if (/\b\d{3}-\d{2}-\d{4}\b|date of birth|student id/i.test(v))
      issues.push(key + " — check sensitive identifiers.");
    if (
      [...v.matchAll(/JC-\d+/gi)].some(
        (x) => x[0].toUpperCase() !== j.code?.toUpperCase(),
      )
    )
      issues.push(key + " — different job number detected.");
  }
  for (const [k, l] of Object.entries({
    resume: "Résumé",
    soq: "SOQ",
    supplement: "Supplemental application",
    letter: "Cover letter",
  })) {
    if (!j[k + "Need"]) issues.push(l + " — confirm whether required.");
    const v = j[k] || "";
    if (
      v &&
      j[k + "Each"] > 0 &&
      answerCounts(v, j[k + "Each"]).includes("over limit")
    )
      issues.push(l + " — individual response over limit.");
    if (v.includes("[Needs confirmation]"))
      issues.push(l + " — unresolved claim.");
  }
  if (j.links?.some((url) => !j.loaded?.includes(url)))
    issues.push("Review unread links under Job sources.");
  if (j.other) issues.push("Check additional attachments: " + j.other);
  const missing = missingAnswers(j);
  if (missing.length)
    issues.push(
      "Check SOQ responses " +
        missing.join(", ") +
        ". I couldn’t match those numbers in the draft.",
    );
  return issues;
}
