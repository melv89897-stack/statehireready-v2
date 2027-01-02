import { planner } from "./soqPlanner.js";
import { missingAnswers } from "./questionCheck.js";
import { soqCoach } from "./soqCoach.js";
import { answerCounts } from "./questionCheck.js";
import { suggest } from "./localAI.js";
import { fields, bind, esc, link } from "./ui.js";
import { makeResume, clues, sources, restricted, audit } from "./analysis.js";
import { docs } from "./intake.js";
import { download, word, renderDocument } from "./exports.js";
import { wordCount } from "./counts.js";
export function writing({ main, s, j, id, save }, key) {
  const locked = j.status === "Submitted",
    can = !locked && !restricted(j) && j.policy === "Assistance allowed";
  const title = docs[key],
    prefix = key + "Format";
  const get = () => j[key] || "";
  const format = () =>
    Object.fromEntries(
      ["size", "spacing", "header", "margin", "font", "pages", "filename"].map(
        (x) => [x, j[prefix + x]],
      ),
    );
  const prompts = clues(sources(j));
  const base = (j.code || "Draft") + "_" + title.replaceAll(" ", "_");
  main.innerHTML =
    link("job/" + id, "← Application dashboard", "text") +
    "<h1>" +
    title +
    "</h1><section>" +
    (key === "supplement" && j.supplementInstructions
      ? `<aside><h3>Supplemental questionnaire</h3><p>Check the original form for checkboxes and formatting. Use the draft below for your notes if the department requires its own form.</p>${(
          j.supplementLinks || []
        )
          .filter((u) => /^https:\/\//i.test(u))
          .map(
            (u) =>
              '<a target="_blank" rel="noopener" href="' +
              esc(u) +
              '">Open original supplemental form ↗</a>',
          )
          .join(
            "<br>",
          )}<details><summary>Read extracted questions and choices</summary><p style="white-space:pre-wrap">${esc(j.supplementInstructions)}</p></details></aside>`
      : "") +
    (key === "soq" && j.soqInstructions
      ? "<h3>SOQ instructions from this job</h3><p style='white-space:pre-wrap'>" +
        esc(j.soqInstructions) +
        "</p>"
      : "") +
    "<details><summary>Original instructions and possible questions</summary>" +
    prompts.map((x) => "<p>" + esc(x) + "</p>").join("") +
    "<p>" +
    esc(sources(j)) +
    "</p></details>" +
    "<fieldset " +
    (locked ? "disabled" : "") +
    ">" +
    (key === "soq"
      ? '<div id="planner"></div>' +
        (can
          ? "<p>Prepare AI draft and Coach my SOQ send your questions, notes, current draft, replies, job excerpts, work duties and courses to OpenAI. Leave out private details.</p>"
          : "")
      : "") +
    (can
      ? '<div class="actions"><button data-mode="draft">Write it for me</button><button data-mode="coach">Coach me</button><button data-mode="self">I’ll write it myself</button></div>'
      : "<p>Manual review only. Confirm assistance rules in Job sources before using templates.</p>") +
    '<div id="helper"></div>' +
    fields(j, [
      [
        key + "Words",
        "Maximum words for the whole draft, only if specified",
        "number",
      ],
      ...(["supplement", "soq"].includes(key)
        ? [[key + "Each", "Per-response word limit, if specified", "number"]]
        : []),
      [key, "Your draft", "area"],
    ]) +
    '<details><summary>Format and file settings</summary><p>Defaults are 12 pt, 1-inch margins and 1.15 spacing. Check the original instructions. PDF uses Helvetica or Times, Word uses your selected font.</p><div class="grid">' +
    fields(
      j,
      [
        ["font", "Word font", ["Arial", "Times New Roman", "Calibri"]],
        ["size", "Font size (pt)", "number"],
        ["margin", "Margins (inches)", "number"],
        ["spacing", "Line spacing", "number"],
        ["header", "Upper-right header (all pages)"],
        ["pages", "Maximum pages, if specified", "number"],
        ["filename", "File name without extension"],
      ].map(([k, ...rest]) => [prefix + k, ...rest]),
    ) +
    '</div></details></fieldset><p id="answers"></p><div id="checks"></div><div class="actions"><button id="word">Download Word</button><button id="preview">Check PDF</button></div><div id="output" role="status"></div></section>';
  const q = (x) => main.querySelector(x),
    editor = q('[data-field="' + key + '"]'),
    out = q("#output");
  const finish = document.createElement("button");
  finish.textContent = "Finish " + title + " and return to checklist";
  finish.disabled = locked || !get().trim();
  finish.onclick = () => {
    if (
      key === "soq" &&
      missingAnswers(j).length &&
      !confirm(
        "I couldn’t match numbered responses for " +
          missingAnswers(j).join(", ") +
          ". Have you verified that every question is answered?",
      )
    )
      return;
    (j.done ??= {})[key] = true;
    save();
    location.hash = "job/" + id;
  };
  q("#checks").before(finish);
  editor.style.minHeight = "270px";
  editor.spellcheck = !restricted(j);
  main
    .querySelectorAll("input[type=number]")
    .forEach((el) => (el.step = "any"));
  let pending;
  let version = 0,
    url;
  const check = () => {
    if (["supplement", "soq"].includes(key))
      q("#answers").textContent = answerCounts(get(), j[key + "Each"]);
    version++;
    clearTimeout(pending);
    if (get().trim())
      pending = setTimeout(() => {
        if (out.isConnected) q("#preview").click();
      }, 1300);
    if (url) URL.revokeObjectURL(url);
    out.textContent = "PDF needs review after edits.";
    q("#checks").innerHTML =
      "<details><summary>Package checks · " +
      audit(j, s).length +
      " items to review</summary>" +
      audit(j, s)
        .map((x) => "<p>" + esc(x) + "</p>")
        .join("") +
      "</details>";
  };
  bind(j, () => {
    finish.disabled = locked || !get().trim();
    if (j.done) {
      delete j.done[key];
      for (const method of ["Online", "Mail", "Hand delivery"])
        delete j.done[method + key];
    }
    save();
    check();
  });
  check();
  const set = (v) => {
    editor.value = v;
    editor.oninput();
  };
  const refreshPlan = () => planner(q("#planner"), j, save, set, locked);
  if (key === "soq") {
    refreshPlan();
    q('[data-field="soqEach"]').addEventListener("input", refreshPlan);
  }
  if (can && key === "soq") {
    q('[data-mode="draft"]').textContent = "Prepare AI draft";
    q('[data-mode="coach"]').textContent = "Coach my SOQ";
  }
  let prior;
  const help = q("#helper");
  main.querySelectorAll("[data-mode]").forEach(
    (b) =>
      (b.onclick = () => {
        const mode = b.dataset.mode;
        if (key === "soq") {
          if (mode === "self") {
            help.replaceChildren();
            editor.focus();
            return;
          }
          return soqCoach({ j, help, get, set, save, mode, refreshPlan });
        }
        const facts = j.profile.experience
          .map((r) => [r.company, r.duties].filter(Boolean).join(" — "))
          .concat(j.profile.education.map((r) => r.courses))
          .filter(Boolean);
        const introduction =
          "<p>Example only · I compared an invoice with the quote and requested a correction.</p>";
        if (mode === "self") {
          help.innerHTML = introduction;
          editor.focus();
          return;
        }
        help.innerHTML =
          "<aside><strong>Local writing templates</strong>" +
          introduction +
          "<details><summary>Review your experience and courses</summary>" +
          facts.map((x) => "<p>" + esc(x) + "</p>").join("") +
          '</details><div id="steps"></div></aside>';
        const steps = q("#steps");
        function preview(v) {
          const current = get();
          steps.innerHTML =
            '<p>Compare with your draft below. Check every fact before applying.</p><textarea aria-label="Suggested wording"></textarea><small></small><button>Use suggestion</button> <button>Discard</button>';
          const input = steps.querySelector("textarea");
          input.value = v;
          input.oninput = () =>
            (steps.querySelector("small").textContent =
              wordCount(input.value) +
              " words · " +
              input.value.length +
              " characters");
          input.oninput();
          const [yes, no] = steps.querySelectorAll("button");
          no.onclick = () => help.replaceChildren();
          yes.onclick = () => {
            if (current !== get())
              return alert("Review again. The draft changed.");
            prior = get();
            const approved = input.value;
            set(approved);
            steps.innerHTML = "<button>Undo</button>";
            steps.firstChild.onclick = () => {
              if (get() === approved) set(prior);
              help.replaceChildren();
            };
          };
        }
        if (globalThis.LanguageModel) {
          const ai = document.createElement("div");
          ai.innerHTML =
            '<p>Optional on-device model · Review every claim before accepting.</p><select aria-label="Writing style"><option>Professional</option><option>Natural</option><option>Analytical</option></select><button>Draft on device</button><small></small>';
          steps.before(ai);
          ai.querySelector("button").onclick = async () => {
            const status = ai.querySelector("small"),
              initial = get();
            status.textContent = "Preparing a suggestion…";
            try {
              const result = await suggest({
                kind: title,
                style: ai.querySelector("select").value,
                current: initial,
                instructions: sources(j),
                facts: [...facts, makeResume(j)],
              });
              if (initial !== get())
                throw Error("Your draft changed. Please try again.");
              preview(result);
              status.textContent = "Check all claims and unresolved questions.";
            } catch (e) {
              status.textContent = e.message;
            }
          };
        }
        if (mode === "draft" && key === "resume") return preview(makeResume(j));
        const questions = [
          "Paste one exact prompt or heading.",
          "What situation did you face?",
          "What did you personally do?",
          "What happened as a result?",
        ];
        const answers = [];
        function ask(n) {
          steps.innerHTML =
            "<label>" +
            questions[n] +
            "<textarea></textarea></label><button>" +
            (n === 3 ? "Review example" : "Continue") +
            "</button>";
          steps.querySelector("button").onclick = () => {
            answers.push(steps.querySelector("textarea").value.trim());
            if (n < 3) ask(n + 1);
            else
              preview(
                [get(), answers[0], answers.slice(1).filter(Boolean).join(" ")]
                  .filter(Boolean)
                  .join("\n\n"),
              );
          };
        }
        if (mode === "draft") {
          steps.innerHTML =
            "<p>Select a confirmed example to start your response. Add your own result and answer every part of the prompt.</p>" +
            facts
              .map(
                (x, i) =>
                  '<button data-i="' +
                  i +
                  '">' +
                  esc(x.slice(0, 90)) +
                  "</button>",
              )
              .join("") +
            '<button id="guided">Build from answers</button>';
          steps
            .querySelectorAll("[data-i]")
            .forEach(
              (el) =>
                (el.onclick = () =>
                  preview(
                    [get(), facts[el.dataset.i]].filter(Boolean).join("\n\n"),
                  )),
            );
          q("#guided").onclick = () => ask(0);
        } else ask(0);
      }),
  );
  q("#word").onclick = async () => {
    try {
      if (!get().trim()) throw Error("Add a draft first.");
      download(
        await word(get(), format()),
        (format().filename || base) + ".docx",
      );
    } catch (e) {
      out.textContent = e.message;
    }
  };
  q("#preview").onclick = async () => {
    clearTimeout(pending);
    const rev = ++version,
      f = format();
    out.textContent = "Reading rendered pages…";
    try {
      const result = await renderDocument(get(), f);
      if (rev !== version || !out.isConnected) return;
      const warnings = [
        result.overflow && "Check margins",
        result.missing && "Text differs from draft",
        f.pages > 0 && result.pages > f.pages && "Page limit exceeded",
        result.blob.size > 5000000 && "File exceeds 5 MB",
        j[key + "Words"] > 0 &&
          wordCount(get()) > j[key + "Words"] &&
          "Word limit exceeded",
      ].filter(Boolean);
      url = URL.createObjectURL(result.blob);
      out.innerHTML =
        "<h3>" +
        result.pages +
        " page(s) · " +
        (warnings.join(" · ") || "No text or margin issues detected") +
        '</h3><p>Verify fonts, line breaks, headers and numbered answers visually before use.</p><a class="btn" target="_blank" href="' +
        url +
        '">Open / print</a> <button>Download PDF</button><iframe title="PDF preview" src="' +
        url +
        '"></iframe>';
      out.querySelector("button").onclick = () =>
        download(result.blob, (f.filename || base) + ".pdf");
    } catch (e) {
      if (rev === version) out.textContent = e.message;
    }
  };
}
