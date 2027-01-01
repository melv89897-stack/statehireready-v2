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
 <div data-first hidden><h3>Recommended version</h3><p data-text></p><small data-count></small>
 <div class="choices"><button data-use>Use recommended version</button><button data-back hidden>Restore previous recommendation</button></div>
 <div data-explain><b>Why this is stronger</b><p data-why></p></div>
 <small>${posting ? "Compared with a posting excerpt. Verify the full posting." : "General writing guidance · No job posting selected"}</small></div>
 <div data-message role="status"></div><button data-undo hidden>Undo application change</button>
 <div data-next hidden>
 <div data-talk><h3>What could make this stronger?</h3><p data-gap></p>
 <details hidden><summary>Earlier messages</summary><div></div></details>
 <label><span data-question></span><textarea rows="2" placeholder="Answer here or ask for a change"></textarea></label>
 <button data-send>Update recommendation</button></div>
 <div class="choices"><button data-more>Continue coaching</button><button data-own>Practice writing my own</button></div>
 <div data-practice hidden><label>My practice version<textarea rows="5" spellcheck="true"></textarea><small></small></label>
 <div class="choices"><button data-apply>Use my version</button><button data-check>Coach my version</button><button data-proof>Fix spelling &amp; grammar</button><button data-revert hidden>Undo corrections</button></div><p data-tip role="status"></p></div></div>`;
  const q = (k) => host.querySelector("[data-" + k + "]"),
    status = host.querySelector("[role=status]"),
    mine = host.querySelector("[data-practice] textarea"),
    reply = host.querySelector("[data-talk] textarea"),
    details = host.querySelector("details");
  let timer,
    active = false,
    serial = 0,
    busy = false;
  const state = (record.dutyGuide ??= {});
  if (state.context !== context || state.current !== field.value) clear();
  // Preserve existing work. Retire feedback written against the old rough notes.
  if (state.first && !state.single) {
    const latest = state.last?.draft ? state.last : state.first;
    if (latest !== state.first) state.back = { draft: state.first.draft };
    state.first = { draft: latest.draft };
    delete state.last;
    state.practice = false;
    state.single = true;
    save();
  }
  function clear() {
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, {
      context: JSON.stringify([title.value, posting]),
      current: field.value,
      original: field.value,
      history: [],
      single: true,
    });
    mine.value = reply.value = "";
  }
  function controls() {
    const valid = (v) =>
      v?.trim() && v.length <= field.maxLength && v !== field.value;
    q("use").disabled = busy || !valid(state.first?.draft);
    q("use").textContent =
      state.first?.draft === field.value
        ? "Already in your application"
        : "Use recommended version";
    q("apply").disabled = busy || !valid(mine.value);
    q("back").disabled = q("more").disabled = q("own").disabled = busy;
    q("undo").disabled = q("revert").disabled = busy;
    q("send").disabled = busy || !reply.value.trim();
    q("check").disabled = q("proof").disabled = busy || !mine.value.trim();
    mine.disabled = reply.disabled = busy;
    showCount(
      host.querySelector("[data-practice] small"),
      mine.value,
      field.maxLength,
    );
  }
  function draw() {
    const { first, history, practice, previous } = state;
    q("first").hidden = !first?.draft;
    const prior = new Set((state.back?.draft || "").toLowerCase().split(/\s+/));
    q("text").innerHTML = (first?.draft || "")
      .split(/(\s+)/)
      .map((word) =>
        state.back && word.trim() && !prior.has(word.toLowerCase())
          ? "<mark>" + esc(word) + "</mark>"
          : esc(word),
      )
      .join("");
    q("why").textContent = first?.feedback || "";
    q("gap").textContent = first?.gap || "";
    q("next").hidden = !first;
    q("explain").hidden = !first?.feedback;
    q("back").hidden = !state.back?.draft;

    q("use").title = "Check the facts before applying";

    showCount(q("count"), first?.draft || "", field.maxLength);
    q("own").hidden = !first?.draft;
    q("own").textContent = practice
      ? "Close practice"
      : "Practice writing my own";
    q("practice").hidden = !practice;
    mine.value = state.mine ?? state.current;
    q("talk").hidden =
      !!practice || (!first?.question && !state.talking && !!first?.draft);
    q("more").hidden = !q("talk").hidden;
    q("gap").hidden = !first?.gap;
    q("question").textContent =
      first?.question || "What would you like to add or change?";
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
    state.practice = false;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    q("message").textContent = undo
      ? "Previous wording restored."
      : "Duties updated in your application.";
    draw();
  }
  q("undo").onclick = () => apply(state.previous, true);
  q("use").onclick = () => apply(state.first.draft);
  q("apply").onclick = () => apply(mine.value);
  q("back").onclick = () => {
    [state.first, state.back] = [state.back, state.first];
    status.textContent =
      "Recommendation restored. Your application is unchanged.";
    save();
    draw();
  };
  q("own").onclick = () => {
    state.practice = !state.practice;
    state.mine ??= state.current;
    draw();
    if (state.practice) mine.focus();
  };
  q("more").onclick = () => {
    state.practice = false;
    state.talking = true;
    draw();
    reply.focus();
  };
  let beforeProof;
  q("revert").onclick = () => {
    mine.value = beforeProof;
    mine.oninput();
  };
  mine.oninput = () => {
    q("tip").textContent = "";
    q("revert").hidden = true;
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
    const practicing = !initial && !follow;
    const original = practicing ? mine.value : state.original;
    const message = practicing ? q("tip") : status;
    q("message").textContent = "";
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
          draft: follow ? state.first?.draft || "" : "",
          practicing,
          history: practicing ? "" : JSON.stringify(state.history).slice(-3000),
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
      if (practicing) {
        if (mode === "review" && data.draft && data.draft !== mine.value) {
          beforeProof = mine.value;
          state.mine = data.draft;
          q("revert").hidden = false;
        }
        message.textContent = [data.feedback, data.question]
          .filter(Boolean)
          .join(" ");
      } else {
        if (
          data.draft &&
          state.first?.draft &&
          data.draft !== state.first.draft
        )
          state.back = state.first;
        if (!data.draft && state.first?.draft) data.draft = state.first.draft;
        state.first = data;
        state.talking = false;
        message.textContent =
          data.draft?.length > field.maxLength
            ? "Over the limit. Ask for a shorter version."
            : !data.draft
              ? "One more detail will help."
              : initial
                ? "Check the facts before using this draft."
                : "Recommendation updated. Your application is unchanged.";
      }
      save();
      draw();
      if (follow) status.scrollIntoView({ block: "start" });
      if (practicing) message.scrollIntoView({ block: "nearest" });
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
    q("tip").textContent = "";
    q("revert").hidden = true;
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
