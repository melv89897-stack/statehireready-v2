import { esc } from "./ui.js";
import { showCount } from "./counts.js";

export const availability = fetch("/api/coach", { cache: "no-store" })
  .then((r) => r.json())
  .then((r) => !!r.configured)
  .catch(() => false);

export function employmentAI(field, title, key) {
  const host = document.createElement("div");
  host.className = "coach inlineCoach wide";
  host.dataset.for = key;
  field.closest("label").after(host);
  const limit = field.maxLength,
    rows = key === "duties" ? 6 : 2;
  host.innerHTML = `<strong>Writing coach · ${key === "duties" ? "Duties" : "Reason for leaving"}</strong>
 <small>AI actions send your job title, wording and replies to OpenAI. Leave out private details.</small>
 <div class="choices"><button data-write>Write it for me</button><button data-coach>Coach me</button><button data-own>I’ll write it myself</button><button data-proof>Fix spelling &amp; grammar</button></div>
 <div role="status"></div><div data-result hidden>
 <div data-why role="note"></div><div class="grid">
 <div data-example hidden><b>AI suggestion</b><p></p><button data-use>Use suggestion</button></div>
 <div data-personal hidden><label>My version<textarea rows="${rows}" spellcheck="true"></textarea><small></small></label>
 <div class="choices"><button data-apply>Use my version</button><button data-check>Check my grammar</button></div>
 <div data-correction hidden><b>Grammar check</b><p></p><button data-copy>Copy corrections into my version</button></div></div>
 </div>
 <div data-dialog hidden><details hidden><summary>Earlier messages</summary><div></div></details>
 <label><span></span><textarea rows="2" placeholder="Answer or ask me to rewrite it another way"></textarea></label>
 <button data-send-ai>Send answer</button></div>
 <button class="text" data-keep>Keep original</button></div>
 <button data-undo hidden>Undo</button>`;
  const q = (s) => host.querySelector(s),
    button = (k) => q("[data-" + k + "]");
  const own = q("[data-personal] textarea"),
    reply = q("[data-dialog] textarea"),
    status = q("[role=status]");
  let suggestion = "",
    correction = "",
    history = "",
    previous,
    busy = false,
    question = "",
    version = 0;
  function refresh() {
    host
      .querySelectorAll("button,textarea")
      .forEach((el) => (el.disabled = busy));
    button("apply").disabled =
      busy ||
      !own.value.trim() ||
      own.value.length > limit ||
      own.value === field.value;
    button("check").disabled = busy || !own.value.trim();
    button("use").disabled =
      busy || suggestion.length > limit || suggestion === field.value;
    button("send-ai").disabled = busy || !reply.value.trim();
    showCount(q("label small"), own.value, limit);
  }
  function reset() {
    version++;
    busy = false;
    suggestion =
      correction =
      history =
      question =
      reply.value =
      own.value =
      status.textContent =
        "";
    button("why").textContent = "";
    q("details div").replaceChildren();
    for (const k of [
      "result",
      "example",
      "personal",
      "dialog",
      "correction",
      "undo",
    ])
      button(k).hidden = true;
    q("details").hidden = true;
    refresh();
  }
  field.addEventListener("input", reset);
  title.addEventListener("input", reset);
  function apply(value) {
    const before = field.value;
    field.value = value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    previous = before;
    status.textContent = "Application updated.";
    button("undo").hidden = false;
    field.scrollIntoView({ block: "center" });
  }
  button("undo").onclick = () => {
    field.value = previous;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    status.textContent = "Original restored.";
  };
  button("use").onclick = () => apply(suggestion);
  button("apply").onclick = () => apply(own.value);
  button("keep").onclick = () => {
    reset();
    status.textContent = "Original kept.";
  };
  function personalize() {
    button("result").hidden = false;
    if (button("personal").hidden) own.value = field.value;
    button("personal").hidden = false;
    refresh();
  }
  button("own").onclick = () => {
    personalize();
    own.focus();
  };
  own.oninput = () => {
    button("correction").hidden = true;
    refresh();
  };
  reply.oninput = refresh;
  button("copy").onclick = () => {
    own.value = correction;
    own.oninput();
    own.focus();
  };
  function ask(text) {
    question = text || "What would you like to add or change?";
    q("[data-dialog] span").textContent = question;
    button("result").hidden = button("dialog").hidden = false;
  }
  async function run(mode, follow = false, personal = false) {
    if (busy) return;
    const original = personal ? own.value : field.value;
    const answer = follow ? reply.value.trim() : "";
    if (!original.trim() && !answer && !suggestion) {
      ask(
        key === "duties"
          ? "What did you do on a typical day?"
          : "Why did you leave this job?",
      );
      reply.focus();
      return;
    }
    const token = version;
    busy = true;
    refresh();
    status.textContent =
      mode === "review" ? "Checking your wording…" : "Working on your draft…";
    status.scrollIntoView({ block: "nearest" });
    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Coach": "1" },
        signal: AbortSignal.timeout(42000),
        body: JSON.stringify({
          field: key,
          title: title.value,
          mode,
          original,
          answer,
          draft: mode === "review" ? "" : suggestion,
          history: mode === "review" ? "" : history,
        }),
      });
      const data = await response.json();
      if (token !== version || !host.isConnected) return;
      if (!response.ok) {
        status.textContent = data.error || "Please try again.";
        return;
      }
      const draft = data.draft?.trim();
      if (!draft && !data.question && !data.feedback) throw Error();
      status.textContent =
        draft?.length > limit
          ? "Over the character limit. Shorten the text before applying."
          : draft
            ? "Review the wording before using it. Your application is unchanged."
            : "The coach needs more detail.";
      if (personal) {
        correction = draft || "";
        button("correction").hidden = false;
        q("[data-correction] p").textContent = [
          correction,
          data.feedback,
          data.question,
        ]
          .filter(Boolean)
          .join("\n");
        button("copy").hidden = !correction || correction === own.value;
        button("correction").scrollIntoView({ block: "nearest" });
        return;
      }
      if (answer) {
        history = (history + "\n" + JSON.stringify({ question, answer })).slice(
          -4800,
        );
        reply.value = "";
      }
      if (question && answer) {
        q("details").hidden = false;
        q("details div").insertAdjacentHTML(
          "beforeend",
          "<p>" +
            esc(question) +
            "</p>" +
            (answer ? "<p><b>You</b> " + esc(answer) + "</p>" : ""),
        );
      }
      if (draft) {
        suggestion = draft;
        button("example").hidden = false;
        q("[data-example] p").textContent = draft;
        personalize();
      }
      button("why").textContent = data.feedback || "";
      ask(data.question);
      button("result").scrollIntoView({ block: "start" });
    } catch {
      if (token === version)
        status.textContent =
          "No reply received. Your text is safe. Try again or use local templates below.";
    } finally {
      if (token === version) {
        busy = false;
        refresh();
      }
    }
  }
  button("write").onclick = () => run("draft");
  button("coach").onclick = () => run("coach");
  button("proof").onclick = () => run("review");
  button("check").onclick = () => run("review", false, true);
  button("send-ai").onclick = () => run("coach", true);
  reset();
}
