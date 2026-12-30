import { bind, fields, esc } from "./ui.js";
export function resume({ s, main, save, render }) {
  main.innerHTML =
    '<h1>My résumé</h1><section><div class="tools"><p>Write your own or start with your saved master details. Check every line before printing.</p><button>Use master details</button>' +
    fields(s, [["resume", "Edit résumé", "area"]]) +
    '</div><h2 class="tools">Print preview</h2><article>' +
    esc(s.resume) +
    '</article><button onclick="print()">Print / Save PDF</button></section>';
  bind(s, () => {
    save();
    main.querySelector("article").textContent = s.resume;
  });
  main.querySelector("button").onclick = () => {
    const m = s.master;
    const draft = [
      m.name,
      [m.email, m.phone].filter(Boolean).join("  •  "),
      "",
      "EXPERIENCE",
      ...m.experience.flatMap((r) => [
        [r.title, r.company].filter(Boolean).join(" — "),
        r.from ? r.from + " – " + (r.to || "Present") : "",
        r.duties,
        "",
      ]),
      "EDUCATION",
      ...m.education.map((r) =>
        [r.degree, r.study, r.institution].filter(Boolean).join(" • "),
      ),
    ].join("\n");
    if (
      !s.resume ||
      confirm("Replace your résumé draft with master details?")
    ) {
      s.resume = draft;
      save();
      render();
    }
  };
}
