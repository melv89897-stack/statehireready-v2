import { nextQuestion } from "./interview.js";
import { postingFor } from "./jobDraft.js";
import { evidence } from "./dutyEvidence.js";
import { showCount } from "./counts.js";
import { esc } from "./ui.js";

function hasDetail(value) {
  const words = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
  return (
    words.length > 0 &&
    ![
      "skip",
      "skipped",
      "na",
      "idk",
      "none",
      "no",
      "yes",
      "notapplicable",
      "dontknow",
      "idontknow",
      "notsure",
      "dontremember",
      "idontremember",
      "nothing",
    ].includes(words)
  );
}
export function dutyCoach(field, title, record, save, job) {
  const host = document.createElement("div");
  host.className = "coach inlineCoach wide dutyGuide";
  host.dataset.for = "duties";
  field.closest("label").after(host);
  const posting = postingFor(job);
  const context = JSON.stringify([title.value, posting]);
  const workspace = localStorage.getItem("shr-mode") || "demo";
  const pref = "shr-auto-" + workspace;
  const enabled = () =>
    !job?.manualDrafts &&
    !record.draftFailed &&
    (localStorage.getItem(pref) === "yes" ||
      (workspace === "demo" && !localStorage.getItem(pref)));
  host.innerHTML = `<div class="row"><strong>Duty statement coach</strong><label><input type="checkbox" data-auto> Automatic draft</label></div>
 <p>A draft is suggested wording. Your duties above change only when you choose a version.</p>
 <small>When on, OpenAI receives your job title and duties after you pause${posting ? " plus an excerpt of this posting or duty statement" : ""}. Practice text and replies go when you ask for feedback or send an answer. Leave out private details.</small>
 <p>${posting ? "For " + esc([job.title, job.code, job.agency].filter(Boolean).join(" · ")) + " · The coach compares your earlier duties with this opening and asks about relevant work you did. Your master stays unchanged." : "Master application · Save your general duties here. Each job gets its own copy."}</p>
 <button data-review>Show me what to change</button><div role="status"></div><button data-retry hidden>Try again</button>
 <div data-first hidden>
 <h3>Choose the duties to put in your application</h3>
 <div class="dutyOption"><div><b>1 · Your original</b><p data-original></p><button data-keep>Keep my wording</button> <button data-edit-keep>Edit duties</button></div>
 <aside><b>What a reviewer can tell</b><p data-startnote></p><a target="_blank" rel="noopener" href="https://calcareers.ca.gov/pdf/std678.pdf">STD 678 · Duties performed ↗</a></aside></div>
 <div data-base class="dutyOption" hidden><div><b>2 · Short rewrite</b><p data-clean></p><button data-initial>Use short rewrite</button> <button data-edit-initial>Edit duties</button></div>
 <aside><b>What changed and what’s missing</b><p data-basereason></p></aside></div>
 <div class="dutyOption" data-latest><div><b data-heading></b><p data-text></p><small data-count></small>
 <button data-use>Use short rewrite</button> <button data-edit-use>Edit duties</button></div>
 <aside data-explain><div data-evidence></div><b data-benefit></b><p data-why></p><p data-limit></p><div data-state><b>California screening guidance</b><p>CalHR lists relevant experience, proficiency with tools and results as possible criteria. Naming the task, how you did it and what you produced helps a reviewer assess your experience.</p>
 <p><a href="https://calcareers.ca.gov/pdf/std678.pdf#page=4" target="_blank" rel="noopener">STD 678 · Employment history, p. 4 ↗</a></p></div>
 <a href="https://calhr.ca.gov/wp-content/uploads/sites/361/2026/07/Hiring-Guide-Final-for-Statewide-Distribution.pdf#page=5" target="_blank" rel="noopener">CalHR hiring guide · Section II, p. 5 ↗</a></aside></div>
 <div data-pending class="dutyOption"><div><b>3 · Detailed duties</b><p>Answer questions or list duties you forgot. You can do both.</p></div><aside><b>Why add details?</b><p>Example only · “Checked invoices” becomes “Compared invoice amounts with vendor quotes and reported differences to the office manager” when you confirm those steps.
 <details><summary>See a help desk example</summary><p>“Helped with computers” could become “Answered support calls, walked staff through printer setup and tested the connection.” Include only steps you performed.</p><a target="_blank" rel="noopener" href="https://www.calcareers.ca.gov/CalHrPublic/FileDownload.aspx?aid=33971518&amp;name=DSITA629-151-1401-008.pdf">Example employer duty statement ↗</a></details></p></aside></div>
 <small>These are writing options, not state ratings. ${posting ? "The coach sees an excerpt of this job posting." : "General guidance only. No job posting selected."}</small></div>
 <div data-message role="status"></div><button data-undo hidden>Undo application change</button>
 <div data-next hidden>
 <div data-last hidden class="card"><h3>Anything important you forgot?</h3><label>Extra duties or details (optional)<textarea data-extra rows="3" placeholder="Add any tasks, tools or results you remembered. Short phrases are fine."></textarea></label><small data-extraCount></small><p>We’ll include your saved answers and this list. Your application stays unchanged until you choose a version.</p><button data-build>Write version 3 now</button> <button data-return>Back to questions</button></div>
 <div data-talk><h3>${posting ? "Strengthen your duties for " + esc(job.title) : "Make your duties stronger"}</h3><p>${posting ? "We’ll connect your experience to the posting." : "For questions about a specific opening, <a href='#new'>add a job</a> and open Experience in its application."}</p><p><b>You can stop anytime.</b> After one answer or list item, choose Finish &amp; review. You can add anything you forgot before writing version 3.</p><small data-current></small><div class="choices"><button data-ask>Answer questions</button><button data-list>Add a quick list</button></div>
 <p data-listtip hidden>Short phrases are fine. Put one task on each line or separate them with commas. We’ll combine these with your original duties and any answers you’ve given.</p><div data-ready hidden class="card"><b>You have enough detail to write version 3.</b><p data-reasoning></p><button data-now>Finish &amp; review</button> <button data-continue>Keep answering questions</button></div><b data-number></b><p data-gap></p>
 <details hidden><summary>Earlier messages</summary><div></div></details>
 <label data-entry><span data-question></span><textarea rows="2" placeholder="Answer here or ask for a change"></textarea><small data-replyCount></small></label>
 <p data-help role="status"></p><button data-send>Save answer &amp; ask next question</button> <button data-skip>Skip question</button> <button data-finish>Write version 3 with my answers</button></div>
 <div class="choices"><button data-more>Add duties or answer more questions</button><button data-own>Practice writing my own</button></div>
 <div data-practice hidden><label>My practice version<textarea rows="5" spellcheck="true"></textarea><small></small></label>
 <div class="choices"><button data-apply>Use my version</button><button data-check>Coach my version</button><button data-proof>Fix spelling &amp; grammar</button><button data-revert hidden>Undo corrections</button></div><p data-tip role="status"></p><div data-personal hidden><label><b data-prompt></b><br>Your answer<textarea rows="3" data-response placeholder="Type your answer here"></textarea><small data-personCount></small></label><small>Your answer saves in this browser as you type. Updating your draft leaves the application unchanged.</small><button data-saveAnswer>Save answer</button> <span data-saved role="status"></span><button data-revise>Update my draft with this answer</button></div></div></div>`;
  const q = (k) => host.querySelector("[data-" + k + "]"),
    status = host.querySelector("[role=status]"),
    mine = host.querySelector("[data-practice] textarea"),
    reply = host.querySelector("[data-talk] textarea"),
    details = host.querySelector("[data-talk] details");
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
  if (state.first?.draft && !state.base && state.back?.draft)
    state.base = state.back.draft;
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
    q("review").hidden = !!state.first;
    q("review").disabled = busy || !field.value.trim();
    q("keep").disabled = busy;
    q("initial").disabled =
      busy || !state.base || state.base.length > field.maxLength;
    q("keep").textContent =
      state.original === field.value
        ? "Keep my wording"
        : "Use my original wording";
    const valid = (v) =>
      v?.trim() && v.length <= field.maxLength && v !== field.value;
    q("use").disabled = busy || !valid(state.first?.draft);
    q("use").textContent =
      state.first?.draft === field.value
        ? "Already in your application"
        : state.history.length && state.first?.draft !== state.base
          ? "Use detailed duties"
          : posting
            ? "Use this version"
            : "Use short rewrite";
    q("apply").disabled = busy || !valid(mine.value);
    q("more").disabled = q("own").disabled = busy;
    q("undo").disabled = q("revert").disabled = busy;
    const list = !!state.listMode;
    q("personal").hidden = !state.personalQuestion;
    q("prompt").textContent = state.personalQuestion || "";
    q("response").value = state.personalAnswer || "";
    showCount(q("current"), field.value, field.maxLength);
    q("current").prepend("Duties in your application · ");
    showCount(q("replyCount"), reply.value);
    showCount(q("personCount"), state.personalAnswer || "");
    showCount(q("extraCount"), q("extra").value);
    q("response").disabled = q("extra").disabled = q("return").disabled = busy;
    q("saveAnswer").disabled = busy || !state.personalAnswer?.trim();
    q("revise").disabled =
      busy || !hasDetail(state.personalAnswer || "") || !mine.value.trim();
    const recommended = !list && !!state.ready;
    q("ready").hidden = !recommended;
    q("reasoning").textContent = state.ready || "";
    q("entry").hidden =
      q("send").hidden =
      q("finish").hidden =
      q("help").hidden =
        recommended;
    q("skip").hidden = list || recommended;
    q("continue").disabled = busy;
    q("ask").disabled = q("list").disabled = busy;
    q("ask").setAttribute("aria-pressed", String(!list));
    q("list").setAttribute("aria-pressed", String(list));
    q("listtip").hidden = !list;
    q("number").hidden = list || recommended;
    q("question").textContent = list
      ? "What else did you do?"
      : state.first?.question ||
        "Think of one task you listed. How did you do it, step by step?";
    reply.placeholder = list
      ? "Answered calls\nCleaned restrooms\nRestocked supplies\nCompleted daily audits"
      : "Type your answer here";
    reply.rows = list ? 5 : 2;
    q("send").textContent = list
      ? "Save list"
      : "Save answer and ask next question";
    q("finish").textContent = "Finish & review";
    q("skip").disabled = busy;
    const answered =
      state.history.some((x) => !x.skipped && hasDetail(x.answer)) ||
      hasDetail(state.notes || "") ||
      hasDetail(state.response || "");
    q("build").disabled =
      q("now").disabled =
      q("finish").disabled =
        busy || !answered;
    q("help").textContent = answered
      ? list
        ? "Choose Finish & review or select Answer questions for more help."
        : "Choose Finish & review anytime, or save your answer to check whether more detail would help."
      : "Add a duty or answer a question to unlock version 3.";
    q("send").disabled =
      busy || !reply.value.trim() || (list && !hasDetail(reply.value));
    q("check").disabled = q("proof").disabled = busy || !mine.value.trim();
    mine.disabled = reply.disabled = busy;
    showCount(
      host.querySelector("[data-practice] small"),
      mine.value,
      field.maxLength,
    );
  }
  function closeLast() {
    q("last").hidden = true;
    q("talk").hidden = false;
    q("own").disabled = false;
  }
  function draw() {
    closeLast();
    const { first, history, practice, previous } = state;
    q("first").hidden = !first?.draft;
    q("original").textContent = state.original;
    const detailed = !!history.length && first?.draft !== state.base;
    q("state").hidden = !detailed;
    q("evidence").innerHTML =
      (detailed || posting) && first?.draft ? evidence(job, first) : "";
    q("base").hidden = !detailed || !state.base;
    q("pending").hidden = detailed || !!posting;
    q("latest").classList.toggle("detailed", detailed);
    q("startnote").textContent =
      state.startNote ||
      first?.originalNote ||
      "The form asks what you personally did. Can a reader identify the task and what you worked on?";
    q("basereason").textContent =
      state.shortNote ||
      "This version uses only your first notes. Your follow-up details appear in version 3.";
    q("benefit").textContent =
      detailed || posting
        ? "Why this version helps"
        : "What changed and what’s missing";
    q("limit").textContent = first?.gap || "";
    q("initial").textContent =
      field.value === state.base
        ? "Short rewrite in application"
        : posting
          ? "Use first job draft"
          : "Use short rewrite";
    q("clean").textContent = state.base || "";
    q("heading").textContent =
      history.length && first?.draft !== state.base
        ? "3 · Detailed duties"
        : posting
          ? "Suggested duties for " + job.title
          : "2 · Short rewrite";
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
    q("explain").hidden = false;

    q("use").title = "Check the facts before applying";

    showCount(q("count"), first?.draft || "", field.maxLength);
    q("own").hidden = !first?.draft;
    q("own").textContent = practice
      ? "Close practice"
      : posting
        ? "Edit it myself"
        : "Practice writing my own";
    q("practice").hidden = !practice;
    q("saved").textContent = "";
    q("tip").textContent = state.personalTip || "";
    mine.value = state.mine ?? state.current;
    q("talk").hidden =
      !!practice ||
      (!state.talking && (detailed || !!posting) && !!first?.draft);
    if (posting) q("more").textContent = "Make it even stronger";
    q("more").hidden = !q("talk").hidden;
    q("gap").hidden = !!first?.draft || !first?.gap;
    q("number").textContent =
      "Question " +
      (history.filter((x) => x.question !== "What else did you do?").length +
        1);
    q("question").textContent =
      first?.question ||
      "Think of one task you listed. How did you do it, step by step?";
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
    if (!undo && value === field.value) {
      q("message").textContent = "Your wording is in Duties performed above.";
      return;
    }
    if (undo) delete state.previous;
    else state.previous = field.value;
    state.current = field.value = value;
    state.practice = false;
    state.talking = false;
    status.textContent = "";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    q("message").textContent = undo
      ? "Previous wording restored."
      : "Duties updated in your application.";
    draw();
    field.scrollIntoView({ block: "center" });
  }
  for (const key of ["keep", "initial", "use"]) {
    q("edit-" + key).onclick = () => {
      if (busy) return;
      const value =
        key === "keep"
          ? state.original
          : key === "initial"
            ? state.base
            : state.first.draft;
      if (
        state.mine &&
        state.mine !== value &&
        state.mine !== state.current &&
        !confirm(
          "Replace your practice text with this version? Your application will stay unchanged.",
        )
      )
        return;
      state.mine = value;
      state.practice = true;
      state.personalTip = state.personalQuestion = state.personalAnswer = "";
      q("revert").hidden = true;
      save();
      draw();
      mine.focus();
    };
  }
  q("keep").onclick = () => apply(state.original);
  q("initial").onclick = () => apply(state.base);
  q("review").onclick = () => {
    clearTimeout(timer);
    send("draft");
  };
  q("undo").onclick = () => apply(state.previous, true);
  q("use").onclick = () => apply(state.first.draft);
  q("apply").onclick = () => apply(mine.value);
  q("own").onclick = () => {
    state.practice = !state.practice;
    state.mine ??= posting ? state.first.draft : state.current;
    save();
    draw();
    if (state.practice) mine.focus();
  };
  q("more").onclick = () => {
    state.practice = false;
    state.talking = true;
    save();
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
    state.personalTip = "";
    state.mine = mine.value;
    save();
    controls();
  };
  function selectPath(list) {
    state.listMode = list;
    reply.value = (list ? state.notes : state.response) || "";
    save();
    controls();
    reply.focus();
  }
  q("ask").onclick = () => selectPath(false);
  q("list").onclick = () => selectPath(true);
  reply.value = (state.listMode ? state.notes : state.response) || "";
  q("response").oninput = () => {
    state.personalAnswer = q("response").value;
    q("saved").textContent = "";
    showCount(q("personCount"), state.personalAnswer);
    q("saveAnswer").disabled = !state.personalAnswer.trim();
    save();
    q("revise").disabled =
      !hasDetail(state.personalAnswer) || !mine.value.trim();
  };
  q("saveAnswer").onclick = () => {
    save();
    q("saved").textContent = "Saved in this browser.";
  };
  q("revise").onclick = () => send("coach", false, "revise");
  reply.oninput = () => {
    state[state.listMode ? "notes" : "response"] = reply.value;
    save();
    controls();
  };
  let retry;
  async function send(mode, follow = false, action = "next") {
    if (busy || !host.isConnected) return;
    if (action === "finish" && q("finish").disabled) return;
    const id = ++serial,
      initial = mode === "draft",
      answer =
        action === "skip"
          ? ""
          : follow
            ? reply.value.trim()
            : action === "revise"
              ? state.personalAnswer.trim()
              : "";
    const pending =
      follow && action !== "skip"
        ? (state.listMode ? state.response : state.notes)?.trim()
        : "";
    const additions = pending
      ? [
          {
            question: state.listMode
              ? state.first?.question || "What did you do?"
              : "What else did you do?",
            answer: pending,
            skipped: false,
          },
        ]
      : [];
    const practicing = !initial && !follow;
    const original = practicing ? mine.value : state.original;
    const message = practicing ? q("tip") : status;
    q("message").textContent = "";
    busy = true;
    controls();
    retry = () => send(mode, follow, action);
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
          interview: follow ? action : "",
          question: follow
            ? q("question").textContent
            : action === "revise"
              ? state.personalQuestion
              : "",
          field: "duties",
          mode,
          title: title.value,
          original,
          posting,
          answer,
          draft: follow ? state.first?.draft || "" : "",
          practicing,
          history: practicing
            ? ""
            : JSON.stringify([...state.history, ...additions]),
        }),
      });
      if (r.status === 401)
        throw Error("Your preview session expired. Reload and sign in again.");
      const data = await r
        .json()
        .catch(() => ({ error: "The coach is unavailable. Please retry." }));
      if (id !== serial || !host.isConnected) return;
      if (
        !r.ok ||
        ((!follow || action === "finish") && !data.draft && !data.question)
      )
        throw Error(data.error || "No draft returned.");
      if (follow) {
        if (action !== "skip") {
          state.history.push(...additions);
          state.notes = state.response = "";
        }
        if (answer || action === "skip")
          state.history.push({
            question: q("question").textContent,
            answer: answer || "Skipped",
            skipped: action === "skip",
          });
        state.response = "";
        if (action !== "finish") state.listMode = false;
        reply.value = "";
      }
      if (follow && action !== "finish") {
        const next = nextQuestion(
          data.question,
          state.history,
          state.original,
          posting,
        );
        const hasFacts =
          state.history.some((x) => !x.skipped && hasDetail(x.answer)) ||
          hasDetail(state.notes || "");
        state.ready =
          data.readiness === "ready" &&
          state.history.some((x) => !x.skipped && hasDetail(x.answer))
            ? data.reason || "You can keep adding details if you remember more."
            : "";
        if (!next) {
          if (hasFacts)
            state.ready =
              "You’ve reached the end of the questions. Review your answers or add a final detail.";
          else {
            state.listMode = true;
            reply.value = state.notes || "";
          }
        }
        state.first.question = next || "What else would you like to add?";
        state.talking = true;
        status.textContent =
          action === "skip"
            ? "Question skipped."
            : "Answer saved for version 3.";
        save();
        draw();
        q("talk").scrollIntoView({ block: "center" });
        return;
      }
      if (practicing) {
        if (
          (mode === "review" || action === "revise") &&
          data.draft &&
          data.draft !== mine.value
        ) {
          beforeProof = mine.value;
          state.mine = data.draft;
          q("revert").hidden = false;
        }
        if (action === "revise") {
          state.personalTip =
            "Your draft is updated. Review it above and choose Use my version when ready.";
          state.personalQuestion = state.personalAnswer = "";
        } else {
          state.personalTip = data.feedback;
          if (mode === "coach" && !state.personalAnswer)
            state.personalQuestion = data.question;
        }
      } else {
        if (
          data.draft &&
          state.first?.draft &&
          data.draft !== state.first.draft
        )
          state.back = state.first;
        if (!data.draft && state.first?.draft) data.draft = state.first.draft;
        if (!follow) {
          state.startNote = data.originalNote;
          state.shortNote = [data.feedback, data.gap].filter(Boolean).join(" ");
          if (data.draft) state.base = data.draft;
        }
        if (follow && action === "finish")
          data.question = nextQuestion(
            data.question,
            state.history,
            state.original,
            posting,
          );
        if (follow && state.first?.draft && !state.base)
          state.base = state.first.draft;
        state.ready = "";
        state.first = data;
        state.talking = follow && action !== "finish" && !!data.question;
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
      if (follow) q("latest").scrollIntoView({ block: "center" });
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
  q("skip").onclick = () => {
    if (
      reply.value.trim() &&
      !confirm(
        "Skip this question and discard the unsent answer? Choose Cancel to keep it.",
      )
    )
      return;
    send("coach", true, "skip");
  };
  q("continue").onclick = () => {
    state.ready = "";
    save();
    draw();
    reply.focus();
  };
  q("now").onclick = q("finish").onclick = () => {
    q("extra").value = state.notes || "";
    q("talk").hidden = true;
    q("last").hidden = false;
    q("own").disabled = true;
    showCount(q("extraCount"), q("extra").value);
    q("extra").focus();
  };
  q("extra").oninput = () => {
    state.notes = q("extra").value;
    if (state.listMode) reply.value = state.notes;
    save();
    controls();
    q("own").disabled = true;
  };
  q("return").onclick = () => {
    state.ready = "";
    closeLast();
    selectPath(false);
  };
  q("build").onclick = () => {
    closeLast();
    send("coach", true, "finish");
  };
  q("send").onclick = () => {
    if (!state.listMode) return send("coach", true);
    save();
    q("help").textContent =
      "List saved in this browser. Choose Finish & review when ready.";
  };
  function schedule() {
    clearTimeout(timer);
    q("auto").checked = enabled();
    controls();
    if (state.first || busy) return;
    status.textContent = !enabled()
      ? "Type your duties above, then choose Show me what to change. This sends your job title and duties to OpenAI."
      : !field.value.trim()
        ? "Describe a task above in your own words."
        : "Your draft will appear here after you pause.";
    if (enabled() && field.value.trim() && active)
      timer = setTimeout(
        () => enabled() && !state.first && send("draft"),
        1800,
      );
  }
  q("auto").onchange = () => {
    if (job) delete job.manualDrafts;
    delete record.draftFailed;
    save();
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
