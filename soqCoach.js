import { promptNotes, promptsFor } from "./questionCheck.js";
import { esc } from "./ui.js";
import { showCount } from "./counts.js";
import { restricted } from "./analysis.js";
import { postingFor } from "./jobDraft.js";
export function soqCoach({ j, help, get, set, save, mode, refreshPlan }) {
  const state = (j.soqGuide ??= { turns: [] });
  const possible = [j.requirements, j.extra]
    .filter(Boolean)
    .flatMap((x) => x.split(/\n/))
    .map((x) => x.trim())
    .filter((x) =>
      /\bSOQ\b|statement of qualifications|^\d+[.)]|\?$|^(describe|explain|provide an example|discuss)\b/i.test(
        x,
      ),
    )
    .join("\n");
  state.prompts ??= j.soqInstructions || possible;
  help.innerHTML = `<aside class="coach"><h3>Build your SOQ for ${esc(j.title)}</h3>
 <label>Check the exact questions and formatting instructions<textarea rows="5" data-prompts placeholder="Paste the SOQ instructions, including all numbered questions.">${esc(state.prompts)}</textarea></label>
 <p>Check these suggested lines against the posting and attachments. Remove unrelated lines. OpenAI receives these instructions, job excerpts, work duties, courses, your draft and answers when you request help.</p>
 <label>Details to add (optional)<textarea data-notes placeholder="List your examples or add a result.">${esc(state.notes)}</textarea></label>
 <div class="actions"><button data-write>Write from my experience</button><button data-interview>Ask me a question</button><button data-grammar>Check my wording</button></div>
 <p role="status"></p><div data-chat></div><div data-options></div></aside>`;
  const q = (k) => help.querySelector("[data-" + k + "]"),
    msg = help.querySelector("[role=status]");
  for (const key of ["prompts", "notes"])
    q(key).oninput = () => {
      state[key] = q(key).value;
      if (key === "prompts") {
        refreshPlan();
        state.turns = [];
        state.question = "";
        state.reply = "";
        state.options = [];
        draw();
      }
      save();
    };
  function draw() {
    q("chat").innerHTML =
      state.turns
        .map(
          (t) =>
            "<p><b>" + esc(t.question) + "</b><br>" + esc(t.answer) + "</p>",
        )
        .join("") +
      (state.question
        ? `<label>${esc(state.question)}<textarea data-reply placeholder="Type your answer here">${esc(state.reply)}</textarea></label><button data-next>Save and ask next question</button> <button data-finish>Finish with my answers</button>`
        : "");
    if (state.question) {
      const count = document.createElement("small");
      q("reply").after(count);
      showCount(count, state.reply || "");
      q("reply").oninput = () => {
        state.reply = q("reply").value;
        showCount(count, state.reply);
        save();
      };
      q("next").onclick = () => request("coach");
      q("finish").onclick = () => request("draft");
    }
    q("options").replaceChildren();
    for (const option of state.options || []) {
      const card = document.createElement("section");
      card.innerHTML = `<b>${esc(option.label)}</b><p>${esc(option.feedback)}</p><textarea rows="7" aria-label="Edit SOQ suggestion">${esc(option.text)}</textarea><small></small><button>Use this version</button>`;
      const edit = card.querySelector("textarea");
      const count = () =>
        showCount(card.querySelector("small"), edit.value, null, j.soqWords);
      edit.oninput = () => {
        option.text = edit.value;
        count();
        save();
      };
      count();
      card.querySelector("button").onclick = () => {
        if (!edit.value.trim()) return;
        state.previous = get();
        set(edit.value);
        draw();
        msg.textContent =
          "Your SOQ draft below has been updated. Check question order and PDF layout.";
      };
      q("options").append(card);
    }
    if (state.previous !== undefined) {
      const undo = document.createElement("button");
      undo.textContent = "Restore previous draft";
      undo.onclick = () => {
        set(state.previous);
        delete state.previous;
        save();
        draw();
      };
      q("options").append(undo);
    }
  }
  async function request(action) {
    if (!state.prompts.trim())
      return (msg.textContent = "Paste the exact SOQ questions first.");
    if (action === "review" && !get().trim())
      return (msg.textContent = "Type your draft below first.");
    if (
      restricted(j) ||
      restricted({ requirements: state.prompts }) ||
      j.policy !== "Assistance allowed"
    )
      return (msg.textContent =
        "Check writing restrictions. Use the manual editor.");
    const turns = [...state.turns];
    if (state.question && state.reply?.trim())
      turns.push({ question: state.question, answer: state.reply });
    const current = get(),
      data = {
        field: "soq",
        mode: action,
        title: j.title || "",
        original: current,
        answer: [
          state.notes,
          ...promptNotes(j).map((x) => x.question + "\n" + x.answer),
        ]
          .filter(Boolean)
          .join("\n"),
        draft: JSON.stringify({
          prompts: state.prompts,
          wordLimit: j.soqWords,
          each: j.soqEach,
          pages: j.soqFormatpages,
          posting: postingFor(j),
        }),
        history: JSON.stringify({
          experience: j.profile.experience.map(({ title, duties }) => ({
            title,
            duties,
          })),
          courses: j.profile.education.map((x) => x.courses),
          turns,
        }),
      };
    msg.textContent = "Reviewing your SOQ…";
    const group = help.querySelectorAll("button,textarea");
    group.forEach((el) => (el.disabled = true));
    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Coach": "1" },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(42000),
      });
      const reply = await res.json();
      if (!msg.isConnected) return;
      if (!res.ok) throw Error(reply.error || "Please retry.");
      state.turns = turns;
      state.reply = "";
      state.question = turns.some(
        (t) =>
          t.question.trim().toLowerCase() ===
          reply.question?.trim().toLowerCase(),
      )
        ? ""
        : reply.question;
      if (reply.draft && action !== "coach") {
        const label =
          action === "review"
            ? "Proofread version"
            : turns.length || state.notes || promptNotes(j).length
              ? "With your details"
              : "From your experience";
        state.options = [
          { label, text: reply.draft, feedback: reply.feedback },
          ...(state.options || []).filter((x) => x.label !== label),
        ].slice(0, 3);
      }
      save();
      draw();
      msg.textContent =
        action === "coach" && !state.question
          ? (reply.feedback || "") +
            " Choose Write from my experience when ready."
          : reply.feedback || "Review the suggestion before using it.";
      (state.question ? q("reply") : q("options")).scrollIntoView({
        block: "center",
      });
    } catch (e) {
      msg.textContent = e.message + " Your draft is unchanged.";
    } finally {
      group.forEach((el) => (el.disabled = false));
    }
  }
  q("write").onclick = () => request("draft");
  q("interview").onclick = () => request("coach");
  q("grammar").onclick = () => request("review");
  draw();
  if (promptsFor(j).length && !state.question && !state.options?.length)
    request(mode);
  else if (mode === "coach") q("interview").focus();
  else q("prompts").focus();
}
