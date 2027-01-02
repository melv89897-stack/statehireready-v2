import { link, bind, fields } from "./ui.js";
export function exams({ s, main, save, render, id }) {
  const j = s.jobs[id];
  main.innerHTML =
    (j ? link("job/" + id, "Return to job checklist", "text") : "") +
    "<h1>Exam eligibility</h1><p>Copy the dates from CalCareers → Exam / Assessment Records → Active Eligibility. Check minimum qualifications separately.</p>" +
    s.exams
      .map(
        (r, i) =>
          '<section><div class="grid">' +
          fields(
            r,
            [
              ["title", "Classification"],
              ["completed", "Exam completed on", "date"],
              ["code", "List code"],
              ["start", "Effective date", "date"],
              ["end", "Expiration date", "date"],
            ],
            "exams." + i + ".",
          ) +
          '</div><p></p><button class="text" data-i="' +
          i +
          '">Remove</button></section>',
      )
      .join("") +
    '<button id="add">+ Add exam</button>';
  function check() {
    main.querySelectorAll("section").forEach((el, i) => {
      const e = s.exams[i],
        today = new Date();
      today.setHours(0, 0, 0, 0);
      const days = Math.round((new Date(e.end + "T00:00") - today) / 86400000);
      el.querySelector("p").textContent = !e.end
        ? "Expiration unknown"
        : e.start > e.end
          ? "Check date order"
          : days < 0
            ? "Expiration date passed"
            : days + " days until expiration";
    });
  }
  bind(s, () => {
    save();
    check();
  });
  check();
  main.querySelector("#add").onclick = () => {
    s.exams.push({ title: j?.classification || "" });
    save();
    render();
  };
  main.querySelectorAll("[data-i]").forEach(
    (b) =>
      (b.onclick = () => {
        if (confirm("Remove this exam?")) {
          s.exams.splice(+b.dataset.i, 1);
          save();
          render();
        }
      }),
  );
}
