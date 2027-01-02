const checks = [
  [
    "application",
    "STD 678 application",
    /std\.?\s*(form\s*)?678|electronic state employment application/i,
  ],
  [
    "exam",
    "Classification exam",
    /\b(exam(ination)?s?|assessment)\b(?!\/employment)/i,
  ],
  [
    "eligibility",
    "Eligibility or transfer route",
    /list eligibility|eligible for lateral|reinstatement|eligibility list/i,
  ],
  [
    "minimum",
    "Minimum qualifications",
    /minimum (requirements|qualifications)|class specification/i,
  ],
  [
    "soq",
    "Statement of Qualifications (SOQ)",
    /statement of qualifications|\bSOQ\b/i,
  ],
  [
    "supplement",
    "Supplemental application or questionnaire",
    /supplemental (application|question|statement)|\bquestionnaire\b/i,
  ],
  ["resume", "Résumé", /r[eé]sum[eé]/i],
  ["letter", "Cover letter", /cover letter/i],
  [
    "transcripts",
    "Transcripts or degree evidence",
    /transcript|copy of (your |the )?degree/i,
  ],
  [
    "background",
    "Background check",
    /background (check|clearance|investigation|screening)|criminal (record|history|offender)|\bCORI\b/i,
  ],
  ["prints", "Live Scan or fingerprinting", /live\s*scan|fingerprint/i],
  [
    "testing",
    "Additional testing or clearance",
    /drug (screen|test)|medical (evaluation|clearance|exam)|physical exam|typing (test|certificate)|written test|tuberculosis/i,
  ],
  [
    "license",
    "License or certification",
    /\blicen[cs]e\b|certification required|professional registration/i,
  ],
  [
    "other",
    "Other forms and attachments",
    /\bform [a-z]+[- ]?\d|additional (form|attachment)|proof of|writing sample|references required/i,
  ],
  [
    "deadline",
    "Filing deadline and delivery",
    /final filing date|postmarked by/i,
  ],
];
const lines = (t) =>
  (t || "")
    .split(/\n+/)
    .map((x) => x.trim())
    .filter(Boolean);
export function requirements(j) {
  const rows = [];
  for (const [name, text] of [
    ["Posting", j.requirements],
    ["Linked material", j.extra],
    ["SOQ instructions", j.soqInstructions],
    ["Supplemental form", j.supplementInstructions],
    ["Duty statement", j.duty],
  ]) {
    let packageSection = false;
    for (const line of lines(text)) {
      if (/^Required Application Package Documents/i.test(line))
        packageSection = true;
      if (
        /^(Desirable Qualifications|Benefits|Contact Information|Equal Opportunity)/i.test(
          line,
        )
      )
        packageSection = false;
      rows.push({ name, line, packageSection });
    }
  }
  return checks.map(([key, label, re]) => {
    const hits = rows
      .filter(
        (r) =>
          !(key === "soq" && r.name === "Supplemental form") && re.test(r.line),
      )
      .map((r) => {
        const l = r.line;
        const status =
          /optional|not required|not requested|does not require/i.test(l)
            ? "Optional / not required"
            : /\b(if you|if applicable|may be required|when applicable|if using|if selected|if relying)\b/i.test(
                  l,
                )
              ? "Conditional"
              : /\b(must|shall|requires?|required|mandatory)\b/i.test(l) ||
                  (r.packageSection && l.length < 110)
                ? "Required"
                : "Review";
        return { ...r, status };
      });
    const found = hits.find((h) => h.status !== "Review") || hits[0];
    const status = j[key + "Need"] || (found ? found.status : "Check source");
    return { key, label, hits, status };
  });
}
export function overview(j) {
  const l = lines(j.requirements);
  const ranges = [];
  l.forEach((x, i) => {
    const pay = x.match(
      /\$[\d,.]+\s*(?:-|–|—|to)\s*\$?[\d,.]+(?:\s*(?:per|\/)\s*(?:hour|month|year|day|week|annum))?/i,
    );
    if (pay) {
      const letter = l[i + 1]?.match(/^([A-F])(?:$| New to State)/)?.[1];
      ranges.push((letter ? "Range " + letter + " · " : "") + pay[0]);
    }
  });
  const start = l.find((x) =>
    /new to state|starting (pay|salary)|appointment.*minimum|hired.*range/i.test(
      x,
    ),
  );
  const desc = l.findIndex((x) => /^Job Description and Duties/i.test(x));
  const org = l.findIndex((x) => /^Department Information/i.test(x));
  const tasks = lines((j.duty || "").replace(/([^.!?])\n(?![•0-9])/g, "$1 "))
    .concat(desc < 0 ? [] : l.slice(desc + 1, desc + 5))
    .flatMap((x) => x.split(/(?<=[.!?])\s+|•/))
    .map((x) =>
      x
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^\(?\d+%\)?\s*/, ""),
    )
    .filter(
      (x) =>
        x.length > 32 &&
        /\b(analy[sz]|review|maintain|respond|support|manage|assist|research|process|coordinat|conduct|perform|provid|monitor|develop|investigat|inspect|prepar|resolv|evaluat|implement|communicat|track|administer|oversee|design|operat|servic|document|ensur|collect|work with)\w*/i.test(
          x,
        ) &&
        !/general statement|name and effective|this position is in|applicants must|job description|duty statement|minimum qualification|reasonable accommodation/i.test(
          x,
        ),
    );
  return {
    ranges: [...new Set(ranges)],
    start,
    tasks: [...new Set(tasks)].sort((a, b) => score(b) - score(a)).slice(0, 3),
    org: org >= 0 ? l[org + 1] : "",
  };
}

function score(x) {
  return (
    (/^(resolve|process|review|maintain|prepare|provide|analyze|coordinate|conduct|monitor|respond|develop|install|assist|evaluate|inspect|collect|work with|manage|research)\b/i.test(
      x,
    )
      ? 4
      : 0) + (x.length < 240 ? 1 : 0)
  );
}
