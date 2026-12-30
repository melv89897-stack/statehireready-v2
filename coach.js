import { availability, employmentAI } from "./employmentAI.js";
import { prepareReview, continueReview } from "./dutyReview.js";
import { dutyQuestions, rewriteDuty, vagueComputer } from "./duties.js";
import { reasonPrompt } from "./reasons.js";
import { showCount } from "./counts.js";
import { esc, icon } from "./ui.js";
import { prompts, propose } from "./prompts.js";
const modes = ["Write it for me", "Coach me", "I’ll write it myself"];
export function coach(root, record, save) {
  const panel = document.createElement("aside");
  panel.className = "coach";
  root.append(panel);
  let key = "duties",
    mode = 1,
    index = 0,
    detail = "";
  const field = (k) => root.querySelector('[data-field$=".' + k + '"]');
  const selected = () => record.coaching?.[key] || [];
  function store(items) {
    record.coaching ??= {};
    record.coaching[key] = items;
    save();
  }
  let ai = false,
    ready = false;
  const sessions = { duties: {}, reason: {} };
  availability.then((ok) => {
    ready = ok;
    const badge = panel.querySelector("[data-ai]");
    if (badge && ok) {
      badge.disabled = false;
      badge.textContent = "Use OpenAI coach";
    }
  });
  function render() {
    const notes =
      key === "reason"
        ? [
            "Enter your reason or answer below. I’ll suggest a draft when I recognize the reason.",
            "Answer the question below to get a draft.",
            "Write your own reason and review the wording before applying it.",
          ]
        : [
            "Choose only duties you actually performed. Review wording combines them with your text.",
            "Choose Yes for tasks you did, or type a specific duty below. Review wording works even if you skip every question.",
            "Write in Duties performed above. Review wording checks basic spelling and punctuation.",
          ];
    const role = prompts(record.title, key);
    const questions =
      key === "duties" ? dutyQuestions(field(key).value, role) : role;
    index = Math.min(index, questions.length - 1);
    const [question, sentence] = questions[index];
    panel.innerHTML = `<strong>${icon("pen-line")} Writing coach</strong> <button data-ai ${ready ? "" : "disabled"}>${ai ? "OpenAI selected" : ready ? "Use OpenAI coach" : "Local help · AI offline"}</button><div class="row"><b>1. What are we working on?</b><div class="choices">${["Duties", "Reason for leaving"].map((x, i) => `<button data-key="${i ? "reason" : "duties"}" aria-pressed="${key === (i ? "reason" : "duties")}">${x}</button>`).join("")}</div></div>
 <b>2. How would you like help?</b><div class="choices modes">${modes.map((x, i) => `<button data-mode="${i}" aria-pressed="${mode === i}">${x}</button>`).join("")}</div>
 <div class="tip"><b>Quick tip</b> ${notes[mode]}<small>Green shows your selection. Only “Use suggestion” replaces your text. You can undo it.</small></div><div class="prompt"></div>
 <div class="review" aria-live="polite"></div>`;
    panel.querySelectorAll("[data-key]").forEach(
      (b) =>
        (b.onclick = () => {
          key = b.dataset.key;
          index = 0;
          render();
        }),
    );
    panel.querySelectorAll("[data-mode]").forEach(
      (b) =>
        (b.onclick = () => {
          mode = Number(b.dataset.mode);
          render();
          if (mode === 2) field(key).focus();
        }),
    );
    panel.querySelector("[data-ai]").onclick = () => {
      ai = true;
      render();
    };
    if (ai)
      return employmentAI(panel, field, key, mode, sessions[key], () => {
        ai = false;
        render();
      });
    const box = panel.querySelector(".prompt");
    if (key === "reason") return reasonPrompt(box, field(key), mode, review);
    const active = selected().filter((x) => questions.some((q) => q[1] === x));
    const example = "<small>Example only · " + esc(sentence) + "</small>";
    if (mode === 1) {
      box.innerHTML = `<small>Starter question ${index + 1} of ${questions.length} · Keep refining your draft below</small><h3>${question}</h3>${example}
 <div class="choices"><button data-yes aria-pressed="${active.includes(sentence)}">Yes</button><button data-no>No / skip</button>${index ? "<button data-back>Previous</button>" : ""}</div>`;
      box.insertAdjacentHTML(
        "beforeend",
        `<label>What else did you do? (optional)<input data-detail placeholder="Describe one task in your own words" value="${esc(detail)}"></label><small>Include the action and the type of file or tool you used.</small><button data-send>Send answer</button>`,
      );
      const input = box.querySelector("[data-detail]");
      const send = box.querySelector("[data-send]");
      send.disabled = !detail.trim();
      input.oninput = () => {
        detail = input.value;
        const hint = input.closest("label").nextElementSibling;
        hint.textContent =
          "Include the action and the type of file or tool you used.";
        send.disabled = !detail.trim();
        panel.querySelector(".review").replaceChildren();
      };
      input.onkeydown = (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          send.click();
        }
      };
      send.onclick = () => box.querySelector("[data-review]").click();
      box.querySelector("[data-back]")?.addEventListener("click", () => {
        index--;
        render();
      });
      for (const b of box.querySelectorAll("[data-yes],[data-no]"))
        b.onclick = () => {
          const yes = b.hasAttribute("data-yes");
          const next = active.filter((x) => x !== sentence);
          if (yes) next.push(sentence);
          store(key === "reason" && yes ? [sentence] : next);
          const finish =
            index === questions.length - 1 || (key === "reason" && yes);
          if (!finish) index++;
          render();
          if (finish) panel.querySelector("[data-review]").click();
        };
    } else if (mode === 0) {
      box.innerHTML =
        "<p>Choose only statements that are true for you. Edit the draft before using it.</p>" +
        questions
          .map(
            ([, x], i) =>
              `<label><input type="checkbox" value="${i}" ${active.includes(x) ? "checked" : ""}>${x}</label>`,
          )
          .join("");
      box.onchange = (e) => {
        const item = questions[e.target.value][1];
        store(
          e.target.checked
            ? key === "reason"
              ? [item]
              : [...active, item]
            : active.filter((x) => x !== item),
        );
        render();
      };
    } else
      box.innerHTML =
        "<p>Write in the field above. Check spelling and describe one specific action.</p>" +
        example;
    box.insertAdjacentHTML(
      "beforeend",
      '<div class="row"><small>' +
        (mode === 2
          ? "Review your own text only"
          : active.length + " selected · Local writing templates") +
        "</small><button data-review>Review wording</button></div>",
    );
    const additions = () =>
      mode === 2
        ? []
        : [
            ...active,
            ...(mode === 1 && detail.trim()
              ? [propose(detail, [], "duties")]
              : []),
          ];
    box.querySelector("[data-review]").onclick = () => {
      if (mode === 1 && vagueComputer(detail)) {
        const input = box.querySelector("[data-detail]");
        const hint = input.closest("label").nextElementSibling;
        hint.setAttribute("role", "status");
        hint.textContent =
          "What did you do on the computer? Replace your answer with one task, such as “I used Excel to track orders,” if true. Then press Send answer.";
        review(
          additions(),
          true,
          "I kept the wording brief and avoided repeating computer work. Add a specific task above for a stronger draft.",
        );
        input.focus();
        input.select();
        return;
      }
      const duplicate =
        mode === 1 &&
        detail.trim() &&
        propose(field(key).value, active, key) ===
          propose(field(key).value, additions(), key);
      review(
        additions(),
        false,
        duplicate
          ? "This duty is already in your draft. I kept it once."
          : mode === 1 && detail.trim()
            ? "Answer included in the draft. Review it before choosing Use suggestion."
            : "",
      );
    };
    if (mode !== 2 && rewriteDuty(field(key).value) !== field(key).value)
      review(
        additions(),
        true,
        "I rewrote the rough wording. Add a specific task above if you want more detail.",
      );
  }
  function review(items, quiet = false, why = "") {
    const el = field(key),
      original = el.value,
      limit = el.maxLength;
    const raw = propose(original, items, key);
    const result =
      key === "duties" ? prepareReview(raw) : { text: raw, notes: [] };
    const draft = result.text,
      out = panel.querySelector(".review");
    if (!draft) {
      out.textContent =
        "Choose a true example or enter your own wording first.";
      return;
    }
    out.innerHTML = `<h3>Review before applying</h3><div class="grid"><div><b>Current wording</b><p>${esc(original || "Empty")}</p></div><label>Suggested wording<textarea spellcheck="true">${esc(draft)}</textarea><small></small></label></div>
 <p>${why || (draft === original ? "No automatic changes. Check the meaning and add specific details if useful." : items.length ? (key === "reason" ? "This replaces the reason with the statement you chose." : "Your selected tasks show what you did. Remove repeated information.") : "Check the suggested spelling, capitalization and punctuation.")}</p>
 <div class="choices"><button data-apply>Use suggestion</button><button data-reject>Keep original</button></div>`;
    const editor = out.querySelector("textarea"),
      apply = out.querySelector("[data-apply]");
    function check() {
      const n = editor.value.length;
      showCount(out.querySelector("small"), editor.value, limit);
      apply.disabled =
        n > limit || !editor.value.trim() || editor.value === original;
    }
    check();
    editor.oninput = check;
    if (key === "duties") {
      out.querySelector("h3").textContent =
        draft === original
          ? "Keep building your duties"
          : "Review and refine your duties";
      out.querySelector("label").firstChild.textContent = "Working draft";
      out.querySelector(".grid + p").textContent =
        "Local writing help • Review every task for accuracy. You can keep editing.";
      continueReview(out, editor, apply, original, result.notes);
    }
    out.querySelector("[data-reject]").onclick = () => {
      out.textContent = "Original kept.";
    };
    apply.onclick = () => {
      if (el.value !== original) {
        out.textContent = "Your original changed. Review again.";
        return;
      }
      const approved = editor.value;
      if (key === "duties") {
        detail = "";
        const input = panel.querySelector("[data-detail]");
        if (input) {
          input.value = "";
          panel.querySelector("[data-send]").disabled = true;
        }
      }
      el.value = approved;
      el.dispatchEvent(new Event("input"));
      out.innerHTML = "Updated this record. <button>Undo</button>";
      out.querySelector("button").onclick = () => {
        if (el.value !== approved) {
          out.textContent = "Newer edits kept.";
          return;
        }
        el.value = original;
        el.dispatchEvent(new Event("input"));
        out.textContent = "Original restored.";
      };
    };
    if (!quiet) out.scrollIntoView({ block: "nearest" });
  }
  field("title").addEventListener("change", () => {
    index = 0;
    key = "duties";
    store([]);
    render();
  });
  for (const target of ["duties", "reason"]) {
    const el = field(target);
    el.addEventListener("focus", () => {
      if (key !== target) {
        key = target;
        index = 0;
        render();
      }
    });
    el.addEventListener("input", (e) => {
      if (!e.isTrusted) return;
      if (ai) {
        render();
        return;
      }
      if (target === "reason") {
        key = target;
        index = 0;
        render();
      } else {
        index = 0;
        render();
      }
    });
  }
  field("reason").parentElement.insertAdjacentHTML(
    "beforeend",
    "<small>Use your own words. The coach below can help you rewrite this.</small>",
  );
  field("duties").spellcheck = true;
  field("reason").spellcheck = true;
  render();
}
