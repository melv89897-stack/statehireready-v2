import { guidance } from "./jobGuide.js";
import { esc, link } from "./ui.js";
import { rank, matches, restricted } from "./analysis.js";
export function compare({ main, j, s, id, save }) {
  const m = j.profile,
    blocked =
      restricted(j) ||
      j.status === "Submitted" ||
      j.policy !== "Assistance allowed";
  main.innerHTML =
    link("job/" + id, "← Application dashboard", "text") +
    "<h1>Job match review</h1><p>Shared terms are leads for your review. They cannot establish a qualification. Changes apply to this job only.</p>";
  main.innerHTML += guidance(j, id);
  const all = matches(j),
    evidence = [
      ...m.experience.map((r) => r.duties),
      ...m.education.map((r) => r.courses),
    ].join(" ");
  main.innerHTML +=
    "<section><h2>Evidence to check</h2><p>" +
    esc(matches(j, evidence).join(" · ") || "No matching terms yet") +
    "</p><b>Have you worked with any of these?</b><p>" +
    esc(
      all.filter((x) => !matches(j, evidence).includes(x)).join(" · ") ||
        "Check the duty statement for additional examples.",
    ) +
    "</p>" +
    m.education
      .map(
        (r) =>
          "<p>" + esc([r.institution, r.study, r.courses].join(" · ")) + "</p>",
      )
      .join("") +
    "</section>";
  if (blocked)
    main.innerHTML +=
      "<p>Suggestions are off. Check submission status and confirm writing permissions in job sources.</p>";
  m.experience.forEach((r, i) => {
    const original = s.master.experience.find(
      (x) => x.company === r.company && x.from === r.from,
    );
    const el = document.createElement("section");
    const hit = matches(j, r.duties || "");
    el.innerHTML =
      "<h2>" +
      esc(r.company || "Employer " + (i + 1)) +
      "</h2><p>" +
      esc(r.title) +
      "</p><b>Master duties</b><p>" +
      esc(original?.duties || "No matching master entry") +
      '</p><b>Job copy</b><p class="currentText"></p><small>Shared terms · ' +
      esc(hit.join(", ") || "None found") +
      "</small>";
    const show = () =>
      (el.querySelector(".currentText").textContent = r.duties || "Empty");
    show();
    if (!blocked) {
      el.insertAdjacentHTML(
        "beforeend",
        "<p>What did you personally do involving " +
          esc(hit[0] || "these requirements") +
          '? Include one example and the result.</p><label>Suggested order · edit before accepting<textarea maxlength="1500"></textarea></label><small></small><p>Sentences with more shared terms come first. Check the meaning before accepting.</p><div class="actions"><button>Keep original</button><button>Accept changes</button><button disabled>Undo</button></div>',
      );
      const editor = el.querySelector("textarea"),
        [keep, use, undo] = el.querySelectorAll("button");
      let previous;
      editor.oninput = () => {
        editor.parentNode.nextElementSibling.textContent =
          1500 - editor.value.length + " characters left";
        use.disabled = !editor.value.trim() || editor.value.length > 1500;
      };
      editor.value = rank(j, r.duties);
      editor.oninput();
      keep.onclick = () => {
        editor.value = r.duties || "";
        editor.oninput();
      };
      use.onclick = () => {
        previous = r.duties;
        r.duties = editor.value;
        save();
        show();
        undo.disabled = false;
      };
      undo.onclick = () => {
        r.duties = previous;
        save();
        show();
        keep.click();
        undo.disabled = true;
      };
    }
    main.append(el);
  });
  main.insertAdjacentHTML(
    "beforeend",
    link("copy/" + id, "Review job application"),
  );
}
