import { esc } from "./ui.js";
import { propose } from "./prompts.js";
import { vagueComputer } from "./duties.js";

export function prepareReview(text) {
  const notes = [];
  const sentences = text.split(/(?<=[.!?])\s+/);
  const hasFiles = sentences.includes("Organized electronic files.");
  const hasWork = sentences.some((x) =>
    /^(Prepared documents|Entered or updated records) on a computer\.$/i.test(
      x,
    ),
  );
  const cleaned = [];
  for (let line of sentences) {
    if (
      hasFiles &&
      hasWork &&
      /^Performed computer tasks and handled files\.$/i.test(line)
    ) {
      notes.push(
        "Kept the specific tasks instead of repeating general computer work.",
      );
      continue;
    }
    if (
      hasWork &&
      /^work(?:ed)? on (?:a )?computers? (?:all day(?: and night)?|long hours)(?: (?:got|was|felt) (?:exhausted|tired))?[.!]?$/i.test(
        line,
      )
    ) {
      notes.push(
        "Left out the hours and fatigue so the draft focuses on your tasks.",
      );
      continue;
    }
    const folder = line.match(
      /^helped organi[sz]e (?:a )?folders? on (?:the |a )?computer\b[ ,]*(.*)$/i,
    );
    if (folder) {
      if (!hasFiles) cleaned.push("Helped organize electronic folders.");
      else notes.push("Kept the file organization duty once.");
      line = folder[1];
      if (!line.replace(/[.!?]/g, "")) continue;
    }
    if (!cleaned.includes(line)) cleaned.push(line);
  }
  let textOut = cleaned.join(" ");
  if (hasWork && hasFiles) {
    textOut = textOut.replace(
      "Prepared documents on a computer. Entered or updated records on a computer. Organized electronic files.",
      "Used a computer to prepare documents, enter or update records, and organize electronic files.",
    );
  }
  return { text: textOut, notes };
}

export function continueReview(out, editor, apply, original, notes) {
  const panel = document.createElement("div");
  panel.className = "tip";
  out.querySelector("h3").after(panel);
  const history = [];
  let resolved = new Set();
  function change(value, token) {
    history.push([editor.value, new Set(resolved)]);
    if (token) resolved.add(token);
    editor.value = value;
    editor.dispatchEvent(new Event("input"));
    draw();
  }
  function draw() {
    const line = editor.value
      .split(/(?<=[.!?])\s+/)
      .find(
        (x) =>
          !resolved.has(x) &&
          (/^[A-Z ,]{7,}[.!?]?$/.test(x) ||
            vagueComputer(x) ||
            /^se?w+e+pfloors?[.!]?$/i.test(x)),
      );
    const sweep = line && /^se?w+e+pfloors?[.!]?$/i.test(line);
    const identical = editor.value === original;
    const files = !line && /organize[d]? electronic files(?! for )/i.test(editor.value);
    const question = sweep
      ? "Did you mean you swept the floor?"
      : line
        ? "What task did you perform? Rewrite the highlighted note below."
        : files
          ? "What kinds of files did you organize? You can also add another task."
          : "What else did you do? Add one task or edit the draft below.";
    panel.innerHTML = `<b>${question}</b>${line ? "<p><mark>" + esc(line) + "</mark></p>" : ""}
   <label>${line ? "Replace this note" : "Add another duty"}<input data-revise placeholder="${files ? "For example, vendor invoices" : "For example, I tracked orders in Excel"}"></label>
   <div class="choices">${sweep ? "<button data-sweep>Yes, I swept the floor</button>" : ""}
   ${files ? "<button data-files disabled>Describe these files</button>" : ""}<button data-write disabled>${line ? "Update draft" : "Add to draft"}</button>
   ${line ? "<button data-omit>Leave this note out</button><button data-as-is>Keep as written</button>" : ""}
   ${history.length ? "<button data-revert>Undo draft change</button>" : ""}</div>
   <small role="status">${esc(notes.join(" "))} ${identical ? "Your text is unchanged. Add detail above or edit below." : "Check the draft below. Only Use suggestion changes your application."}</small>`;
    const input = panel.querySelector("input"),
      write = panel.querySelector("[data-write]");
    const replace = (value) =>
      change(
        editor.value
          .replace(line, () => value)
          .replace(/ {2,}/g, " ")
          .trim(),
      );
    const fileBtn = panel.querySelector("[data-files]");
    if (fileBtn)
      fileBtn.onclick = () =>
        change(
          editor.value.replace(
            /electronic files/i,
            () =>
              "electronic files for " +
              input.value.trim().replace(/[.!?]+$/, ""),
          ),
        );
    input.oninput = () => {
      write.disabled = !input.value.trim();
      if (fileBtn) fileBtn.disabled = write.disabled;
    };
    input.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        (fileBtn || write).click();
      }
    };
    write.onclick = () => {
      const task = propose(input.value, [], "duties");
      if (line) replace(task);
      else {
        const updated = propose(editor.value, [task], "duties");
        if (updated === editor.value) {
          panel.querySelector("small").textContent =
            "That task is already included. Try adding the tool you used or what you checked.";
          return;
        }
        change(updated);
      }
    };
    if (sweep)
      panel.querySelector("[data-sweep]").onclick = () =>
        replace("Swept floors.");
    if (line) {
      panel.querySelector("[data-omit]").onclick = () => replace("");
      panel.querySelector("[data-as-is]").onclick = () =>
        change(editor.value, line);
      apply.disabled = true;
    }
    if (history.length)
      panel.querySelector("[data-revert]").onclick = () => {
        [editor.value, resolved] = history.pop();
        editor.dispatchEvent(new Event("input"));
        draw();
      };
  }
  editor.addEventListener("input", (e) => {
    if (e.isTrusted) draw();
  });
  draw();
}
