import { esc } from "./ui.js";
import { showCount } from "./counts.js";
import { promptsFor, promptNotes } from "./questionCheck.js";
export function planner(root, j, save, set, locked) {
  const prompts = promptsFor(j);
  root.replaceChildren();
  if (!prompts.length) return;
  root.innerHTML = `<h3>Work through the SOQ one question at a time</h3>
 <p>These questions come from numbered lines. Check them against the posting. Your notes save in this browser for this job. Only your final draft goes into the download.</p>
 <strong data-total></strong>
 ${prompts.map(({ text, number }) => `<div class="dutyOption"><label style="white-space:pre-line">${esc(text)}<textarea aria-label="Notes for question ${number}" rows="4" placeholder="What did you do? How did you do it? What happened?" ${locked ? "disabled" : ""}>${esc(j.soqNotes?.[text] || "")}</textarea><small></small></label><aside><b>Question ${number}</b><p>Use a specific example that answers each part. Include your role, the steps you took and the outcome if you know it.</p></aside></div>`).join("")}
 <button data-combine>Copy my numbered answers into my draft</button><p data-result role="status"></p>`;
  const combine = root.querySelector("button");
  const update = () => {
    const n = promptNotes(j).length;
    root.querySelector("[data-total]").textContent =
      n + " of " + prompts.length + " questions have notes";
    combine.disabled = locked || !n;
  };
  root.querySelectorAll("textarea").forEach((el, i) => {
    const count = () =>
      showCount(el.nextElementSibling, el.value, null, j.soqEach);
    el.oninput = () => {
      (j.soqNotes ??= {})[prompts[i].text] = el.value;
      count();
      update();
      save();
    };
    count();
  });
  combine.onclick = () => {
    const text = prompts
      .map(({ text, number }) =>
        j.soqNotes?.[text]?.trim()
          ? number + ". " + j.soqNotes[text].trim()
          : "",
      )
      .filter(Boolean)
      .join("\n\n");
    if (
      j.soq?.trim() &&
      j.soq !== text &&
      !confirm(
        "Replace your current draft with these answers? Your notes will stay here.",
      )
    )
      return;
    set(text);
    root.querySelector("[data-result]").textContent =
      "Draft updated below. Check it against the posting before finishing.";
  };
  update();
}
