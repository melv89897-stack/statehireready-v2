import { showCount } from "./counts.js";
import { esc } from "./ui.js";

export function dutyCoach(field, title, record, save, job) {
  const host = document.createElement("div");
  host.className = "coach inlineCoach wide dutyGuide";
  host.dataset.for = "duties";
  field.closest("label").after(host);
  const posting = (job?.duty || job?.requirements || "").trim().slice(0, 3400);
  const context = JSON.stringify([title.value, posting]);
  const workspace = localStorage.getItem("shr-mode") || "demo";
  const pref = "shr-auto-" + workspace;
  const enabled = () =>
    localStorage.getItem(pref) === "yes" ||
    (workspace === "demo" && !localStorage.getItem(pref));
  host.innerHTML = `<div class="row"><strong>Duty statement coach</strong><label><input type="checkbox" data-auto> Automatic draft</label></div>
 <small>When on, OpenAI receives your job title and duties after you pause${posting ? " plus an excerpt of this posting or duty statement" : ""}. Practice text and replies go when you ask for feedback or send an answer. Leave out private details.</small>
 <div role="status"></div><button data-retry hidden>Try again</button>
 <div data-first hidden><h3>Suggested duties</h3><p data-text></p><button data-use>Use AI draft</button>
 <h3>Why this wording works</h3><p data-why></p>
 <h3>${posting ? "How your experience fits this job" : "What a state reviewer can see"}</h3>
 <p data-gap></p><small>${posting ? "Based on an excerpt. Check the full posting." : "General writing guidance. Open a job copy for a posting comparison."}</small></div>
 <div data-next hidden><button data-own>I’ll try my own version</button>
 <div data-practice hidden><label>My version<textarea rows="5" spellcheck="true"></textarea><small></small></label>
 <div class="choices"><button data-apply>Use my version</button><button data-check>Coach my version</button><button data-proof>Fix spelling &amp; grammar</button></div></div>
 <div data-revision hidden><h3>Coach feedback</h3><p data-note></p><p data-update></p><button data-adopt>Use revision</button> <button data-copy>Edit revision</button></div>
 <details hidden><summary>Earlier messages</summary><div></div></details>
 <label><span data-question></span><textarea rows="2" placeholder="Answer here or ask for a change"></textarea></label>
 <button data-send>Send answer</button></div>
 <div data-message role="status"></div><button data-undo hidden>Undo</button>`;
  const q = (k) => host.querySelector("[data-" + k + "]"),
    status = host.querySelector("[role=status]"),
    mine = host.querySelector("[data-practice] textarea"),
    reply = host.querySelector("[data-next]>label textarea"),
    details = host.querySelector("details");
  let timer,
    active = false,
    serial = 0,
    busy = false;
  const state = (record.dutyGuide ??= {});
  if (state.context !== context || state.current !== field.value) clear();
  function clear() {
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, {
      context: JSON.stringify([title.value, posting]),
      current: field.value,
      original: field.value,
      history: [],
    });
    mine.value = reply.value = "";
  }
  function controls() {
    const valid = (v) =>
      v?.trim() && v.length <= field.maxLength && v !== field.value;
    q("use").disabled = !valid(state.first?.draft);
    q("use").textContent =
      state.first?.draft === field.value
        ? "Already in your application"
        : "Use AI draft";
    q("apply").disabled = !valid(mine.value);
    q("adopt").disabled = !valid(state.last?.draft);
    q("send").disabled = busy || !reply.value.trim();
    q("check").disabled = q("proof").disabled = busy || !mine.value.trim();
    mine.disabled = reply.disabled = busy;
    showCount(host.querySelector("label small"), mine.value, field.maxLength);
  }
  function draw() {
    const { first, last, history, practice, previous } = state;
    q("first").hidden = !first?.draft;
    q("text").textContent = first?.draft || "";
    q("why").textContent = first?.feedback || "";
    q("gap").textContent = first?.gap || "";
    q("next").hidden = !first;
    q("own").hidden = !!practice;
    q("practice").hidden = !practice;
    mine.value = state.mine ?? state.original;
    q("revision").hidden = !last && !!first?.draft;
    q("note").textContent = [last?.feedback, last?.gap]
      .filter(Boolean)
      .join(" ");
    q("update").textContent = last?.draft || "";
    q("copy").hidden = q("adopt").hidden = !last?.draft;
    q("question").textContent =
      (last || first)?.question || "What would you like to add or change?";
    details.hidden = !history.length;
    details.querySelector("div").innerHTML = history
      .map(
        (x) =>
          "<p>" +
          esc(x.question) +
          "</p><p><b>You</b> " +
          esc(x.answer) +
          "</p>",
      )
      .join("");
    q("undo").hidden = previous === undefined;
    controls();
  }
  function apply(value, undo = false) {
    if (undo) delete state.previous;
    else state.previous = field.value;
    state.current = field.value = value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    q("message").textContent = undo
      ? "Previous wording restored."
      : "Duties updated. Your drafts are still here.";
    draw();
  }
  q("undo").onclick = () => apply(state.previous, true);
  q("use").onclick = () => apply(state.first.draft);
  q("apply").onclick = () => apply(mine.value);
  q("adopt").onclick = () => apply(state.last.draft);
  function practice(value) {
    state.practice = true;
    state.mine = value;
    save();
    draw();
    mine.focus();
  }
  q("own").onclick = () => practice(state.original);
  q("copy").onclick = () => practice(state.last.draft);
  mine.oninput = () => {
    state.mine = mine.value;
    save();
    controls();
  };
  reply.oninput = controls;
  let retry;
  async function send(mode, follow = false) {
    if (busy || !host.isConnected || (mode === "draft" && !enabled())) return;
    const id = ++serial,
      initial = mode === "draft",
      answer = follow ? reply.value.trim() : "";
    const original = initial
      ? state.original
      : state.practice && mine.value.trim()
        ? mine.value
        : state.original;
    const message = initial ? status : q("message");
    busy = true;
    controls();
    retry = () => send(mode, follow);
    q("retry").hidden = true;
    message.textContent = initial
      ? "Writing your suggested duties…"
      : "Reviewing your wording…";
    try {
      const r = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Coach": "1" },
        signal: AbortSignal.timeout(42000),
        body: JSON.stringify({
          guided: true,
          field: "duties",
          mode,
          title: title.value,
          original,
          posting,
          answer,
          draft: follow ? (state.last || state.first)?.draft || "" : "",
          history:
            mode === "review" ? "" : JSON.stringify(state.history).slice(-3000),
        }),
      });
      if (r.status === 401)
        throw Error("Your preview session expired. Reload and sign in again.");
      const data = await r
        .json()
        .catch(() => ({ error: "The coach is unavailable. Please retry." }));
      if (id !== serial || !host.isConnected) return;
      if (!r.ok || (!data.draft && !data.question))
        throw Error(data.error || "No draft returned.");
      if (follow) {
        state.history.push({ question: q("question").textContent, answer });
        reply.value = "";
      }
      if (!state.first?.draft) state.first = data;
      else state.last = data;
      message.textContent =
        data.draft?.length > field.maxLength
          ? "Over the limit. Ask for a shorter version."
          : initial
            ? "Check the facts before using this draft."
            : "";
      save();
      draw();
      if (!initial) q("revision").scrollIntoView({ block: "nearest" });
    } catch (e) {
      if (id !== serial) return;
      message.textContent =
        (e instanceof TypeError || e.name === "TimeoutError"
          ? "Couldn’t reach the coach. Check your connection and retry."
          : e.message) + " Your wording is safe.";
      message.after(q("retry"));
      q("retry").hidden = false;
    } finally {
      if (id === serial) {
        busy = false;
        controls();
      }
    }
  }
  q("retry").onclick = () => retry();
  q("check").onclick = () => send("coach");
  q("proof").onclick = () => send("review");
  q("send").onclick = () => send("coach", true);
  function schedule() {
    clearTimeout(timer);
    q("auto").checked = enabled();
    if (state.first || busy) return;
    status.textContent = !enabled()
      ? "Turn on Automatic draft once to enable it for this workspace."
      : !field.value.trim()
        ? "Describe a task above in your own words."
        : "Your draft will appear here after you pause.";
    if (enabled() && field.value.trim() && active)
      timer = setTimeout(() => send("draft"), 1800);
  }
  q("auto").onchange = () => {
    localStorage.setItem(pref, q("auto").checked ? "yes" : "no");
    document
      .querySelectorAll(".dutyGuide")
      .forEach((el) => el.dispatchEvent(new Event("duty-pref")));
  };
  host.addEventListener("duty-pref", schedule);
  function changed() {
    if (
      state.current === field.value &&
      state.context === JSON.stringify([title.value, posting])
    )
      return;
    serial++;
    busy = false;
    clear();
    save();
    q("message").textContent = "";
    q("retry").hidden = true;
    draw();
    schedule();
  }
  field.addEventListener("input", changed);
  title.addEventListener("input", changed);
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      active = true;
      observer.disconnect();
      schedule();
    }
  });
  observer.observe(host);
  draw();
  schedule();
}
