import { esc } from "./ui.js";
import { showCount } from "./counts.js";

export const availability = fetch("/api/coach", { cache: "no-store" })
  .then((r) => r.json())
  .then((r) => !!r.configured)
  .catch(() => false);

export function employmentAI(panel, field, key, mode, session, local) {
  const original = field(key).value;
  const title = field("title").value;
  if (session.original !== original || session.title !== title)
    Object.assign(session, {
      title,
      original,
      history: "",
      draft: "",
      answer: key === "duties" ? original : "",
      source: original,
      started: false,
      question: "",
      feedback: "",
    });
  const box = panel.querySelector(".prompt");
  panel.querySelector(".tip").textContent =
    "OpenAI receives your job title, this field, draft and coaching conversation when you send. Leave out names and contact details. Only Use suggestion changes your application.";
  box.innerHTML = `<h3 data-question></h3><label><span data-label></span><textarea rows="2" placeholder="Use your own words. Spelling doesn’t matter."></textarea></label>
 <div class="choices"><button data-send-ai></button><button data-local>Use local help</button></div>
 <p role="status"></p><section hidden><p data-feedback></p><div class="grid"><div><b>Current wording</b><p>${esc(original || "Empty")}</p></div>
 <label>Editable draft<textarea rows="${key === "duties" ? 7 : 2}"></textarea><small></small></label></div>
 <div class="choices"><button data-use>Use suggestion</button><button data-more>Keep coaching</button><button data-keep>Keep original</button></div></section>`;
  const get = (s) => box.querySelector(s);
  const [answer, editor] = box.querySelectorAll("textarea");
  const send = get("[data-send-ai]"),
    status = get("[role=status]"),
    use = get("[data-use]");
  let busy = false;
  const startingDuties = () => key === "duties" && !session.started;
  function check() {
    use.disabled =
      busy ||
      !editor.value.trim() ||
      editor.value === original ||
      editor.value.length > field(key).maxLength;
    showCount(get("small"), editor.value, field(key).maxLength);
    send.disabled =
      busy ||
      !(
        answer.value.trim() ||
        (!startingDuties() && original.trim()) ||
        editor.value.trim()
      );
    send.textContent = busy
      ? "Working…"
      : !startingDuties() && answer.value.trim()
        ? "Send answer"
        : session.started
          ? "Refine draft"
          : ["Write my draft", "Start coaching", "Review my wording"][mode];
  }
  function draw() {
    const prefilled = startingDuties() && original.trim();
    get("[data-label]").textContent = prefilled
      ? "Duties from above · Edit or add details here before sending."
      : "Your answer or notes";
    answer.rows = prefilled ? 6 : 2;
    get("[data-question]").textContent =
      (prefilled && "Review your duties") ||
      session.question ||
      (session.started
        ? "What would you like to add or change?"
        : key === "duties"
          ? "What did you do in this job?"
          : "Why did you leave?");
    answer.value = session.answer;
    editor.value = session.draft;
    get("section").hidden = !session.draft;
    get("[data-feedback]").textContent = session.feedback;
    check();
  }
  answer.oninput = () => {
    session.answer = answer.value;
    check();
  };
  editor.oninput = () => {
    session.draft = editor.value;
    check();
  };
  get("[data-local]").onclick = local;
  get("[data-more]").onclick = () => answer.focus();
  get("[data-keep]").onclick = () => {
    session.original = null;
    local();
  };
  send.onclick = async () => {
    busy = true;
    editor.disabled = answer.disabled = true;
    check();
    status.textContent = "Waiting for OpenAI…";
    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Coach": "1" },
        body: JSON.stringify({
          field: key,
          mode: ["draft", "coach", "review"][mode],
          title,
          original: startingDuties() ? session.answer : session.source,
          draft: session.draft,
          answer: startingDuties() ? "" : session.answer,
          history: session.history,
        }),
      });
      const data = await response.json();
      if (!box.isConnected) return;
      if (!response.ok) {
        status.textContent = data.error || "Please try again.";
        return;
      }
      if (startingDuties()) {
        session.source = session.answer;
      } else
        session.history = (
          session.history +
          "\n" +
          JSON.stringify({ question: session.question, answer: session.answer })
        ).slice(-5500);
      session.started = true;
      session.draft = data.draft || session.draft;
      session.question = data.question;
      session.feedback = data.feedback;
      session.answer = "";
      draw();
      status.textContent = session.draft
        ? "OpenAI replied. Review the facts before applying."
        : data.feedback;
      get("[data-question]").scrollIntoView({ block: "nearest" });
    } catch {
      status.textContent = "Couldn’t reach the coach. Retry or use local help.";
    } finally {
      busy = false;
      editor.disabled = answer.disabled = false;
      check();
    }
  };
  use.onclick = () => {
    const approved = editor.value,
      el = field(key);
    if (el.value !== original) return;
    el.value = approved;
    el.dispatchEvent(new Event("input"));
    box.innerHTML = "<p>Updated this job.</p><button>Undo</button>";
    get("button").onclick = () => {
      if (el.value === approved) {
        el.value = original;
        el.dispatchEvent(new Event("input"));
      }
      local();
    };
  };
  draw();
}
