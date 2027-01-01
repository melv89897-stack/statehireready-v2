import { rank, restricted } from "./analysis.js";
export function blank() {
  return {
    master: { education: [], experience: [], step: 0 },
    jobs: [],
    resume: "",
    exams: [],
  };
}
export function copyJob(master, details) {
  const profile = structuredClone(master);
  for (const row of profile.experience || []) {
    delete row.dutyGuide;
    if (
      row.duties &&
      details.policy === "Assistance allowed" &&
      !restricted(details)
    ) {
      const original = row.duties;
      const tailored = rank(details, original);
      row.jobOrder = { original, tailored };
      row.duties = tailored;
    }
  }
  return {
    ...details,
    profile,
    status: "In progress",
  };
}
export function example() {
  const s = blank();
  s.master = {
    name: "Jordan Lee",
    email: "jordan@example.com",
    phone: "555-0100",
    school: "Yes",
    step: 2,
    education: [
      {
        institution: "Example University",
        study: "Business Administration",
        degree: "BS",
        courses: "Finance, business communication",
      },
    ],
    experience: [
      {
        title: "Office Manager",
        company: "Example Construction",
        from: "2020-01-01",
        to: "2025-01-01",
        hours: "40",
        duties:
          "Reviewed construction invoices against vendor quotes and reported differences to management.",
      },
    ],
  };
  s.jobs.push(
    copyJob(s.master, {
      title: "Contract Analyst",
      agency: "Department of Health Care Services",
      code: "JC-542300",
      date: "2027-01-07",
      classification: "Analyst II",
      requirements:
        "Résumé and supplemental application. Check the full posting for prompts and formatting before writing.",
    }),
  );
  return s;
}
export function duration(a, b) {
  if (!a || !b) return "";
  if (b < a) return "Check date order";
  const [y, m, d] = a.split("-").map(Number),
    [Y, M, D] = b.split("-").map(Number);
  const n = (Y - y) * 12 + M - m - Number(D < d);
  return Math.floor(n / 12) + " yr " + (n % 12) + " mo";
}
