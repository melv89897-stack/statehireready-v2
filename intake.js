import { sections } from "./postingFields.js";
import { summary } from "./jobChecklist.js";
import { requirements } from "./postingReview.js";
import { prepareDrafts, postingFor } from "./jobDraft.js";
import { fields, bind, esc, link } from "./ui.js";
import { detect, clues, sources } from "./analysis.js";
import { copyJob } from "./model.js";
export async function pdfText(data) {
  const pdf = await import("pdfjs-dist/build/pdf.mjs");
  pdf.GlobalWorkerOptions.workerSrc = "./pdf.worker.min.mjs";
  const doc = await pdf.getDocument({ data, isEvalSupported: false }).promise;
  let text = "",
    links = [];
  for (let n = 1; n <= Math.min(doc.numPages, 60); n++) {
    const page = await doc.getPage(n);
    text +=
      (await page.getTextContent()).items
        .map((x) => (x.str || "") + (x.hasEOL ? "\n" : " "))
        .join("") + "\n";
    for (const a of await page.getAnnotations())
      if (a.url) links.push([a.url, "PDF link"]);
  }
  await doc.destroy();
  if (!text.trim()) throw Error("No readable text. Paste a transcription.");
  return { text, links };
}
export async function readFile(file) {
  if (file.size > 8000000) throw Error("Choose a file under 8 MB.");
  return /\.pdf$/i.test(file.name)
    ? pdfText(await file.arrayBuffer())
    : { text: await file.text(), links: [] };
}
async function fetchSource(url) {
  const res = await fetch("/read?url=" + encodeURIComponent(url), {
    signal: AbortSignal.timeout(14000),
  });
  if (!res.ok)
    throw Error("Cannot read this source. Upload or paste it below.");
  return res.headers.get("content-type").includes("pdf")
    ? pdfText(await res.arrayBuffer())
    : res.json();
}
const details = [
  ["title", "Working title"],
  ["code", "Job control number"],
  ["classification", "Classification"],
  ["agency", "Department"],
  ["date", "Filing deadline", "date"],
];
export const docs = {
  resume: "Résumé",
  soq: "Statement of qualifications",
  supplement: "Supplemental application",
  letter: "Cover letter",
};
export function intake({ main, j, s, save, go, id, fresh }) {
  const draft = structuredClone(j);
  main.innerHTML =
    link(fresh ? "jobs" : "job/" + id, "← Back", "text") +
    "<h1>" +
    (fresh ? "Add a job" : "Review job sources") +
    "</h1>" +
    "<section><h2>1. Start with the posting</h2><p>Paste a public CalCareers link or JC number below. You can also paste the full posting or upload its PDF.</p>" +
    fields(draft, [
      ["url", "Public posting link, JC number or paste a full posting", "text"],
    ]) +
    '<button id="read">Read posting and links</button><p role="status"></p><aside><b>What to bring from CalCareers</b><p>Include the JC number, department, classification, pay, deadline, special requirements and application package list. Open the duty statement and any separate SOQ or supplemental questions. Copy all prompts and formatting rules into the boxes below if they were missed. Include the exam bulletin, class specification and any testing or license instructions. Leave personal records out.</p></aside><details><summary>Source links and reading status</summary><div id="links"></div></details>' +
    [
      ["requirements", "Full job posting"],
      ["duty", "2. Duties from the posting or duty statement"],
      ["soqInstructions", "SOQ instructions and questions"],
      ["supplementInstructions", "Supplemental questionnaire or application"],
      ["extra", "3. Linked instructions, classification and other documents"],
    ]
      .map(
        ([k, l]) =>
          "<h3>" +
          l +
          '</h3><input aria-label="Upload ' +
          l +
          '" type="file" accept=".pdf,.txt" data-load="' +
          k +
          '">' +
          fields(draft, [[k, "Paste or check extracted text", "area"]]) +
          (k === "requirements" ? '<div id="brief"></div>' : ""),
      )
      .join("") +
    '<button id="scan">Find requirements</button></section><section><h2>4. Confirm the details</h2><p>Check suggested fields against the posting. Missing instructions stay unresolved.</p><div class="grid">' +
    fields(draft, details) +
    '</div><div id="signals"></div><h3>What must you submit?</h3><p>Confirm each choice after reviewing the original instructions, including linked forms. A missing match does not mean optional.</p><div class="grid">' +
    fields(draft, [
      ...Object.entries(docs).map(([k, l]) => [
        k + "Need",
        l,
        ["Required", "Optional", "Not requested"],
      ]),
      [
        "policy",
        "Writing assistance rules",
        ["Unsure", "Assistance allowed", "Independent work only"],
      ],
      ["other", "Other required attachments"],
    ]) +
    '</div><label><input id="draftAI" type="checkbox" ' +
    (fresh &&
    localStorage.getItem(
      "shr-auto-" + (localStorage.getItem("shr-mode") || "demo"),
    ) !== "no"
      ? "checked"
      : "") +
    '> Prepare job-specific duties automatically</label><p>When assistance is allowed, this sends past job titles, duties and excerpts of job materials to OpenAI. Leave out private details. You choose which drafts to use.</p><button id="create">' +
    (fresh ? "Create job copy" : "Save sources") +
    "</button></section>";
  bind(draft, () => {});
  const q = (x) => main.querySelector(x),
    msg = q("[role=status]");
  function set(key, value) {
    const el = q('[data-field="' + key + '"]');
    el.value = value;
    el.oninput();
  }
  const suggested = {};
  function scan() {
    const extracted = sections(draft.requirements || "");
    const linked = sections(draft.extra || "");
    for (const k of ["duty", "soqInstructions"]) {
      if (!draft[k] || draft[k] === suggested[k]) {
        const value = linked[k] || extracted[k];
        suggested[k] = value;
        if (draft[k] !== value) set(k, value);
      }
    }
    const raw = { ...draft };
    for (const k of Object.keys(docs)) delete raw[k + "Need"];
    const suggestions = requirements(raw);
    for (const { key, status } of suggestions) {
      if (!Object.hasOwn(docs, key)) continue;
      const field = key + "Need";
      if (!draft[field] || draft[field] === suggested[field]) {
        const value =
          status === "Required"
            ? "Required"
            : status === "Optional / not required"
              ? "Optional"
              : "";
        set(field, value);
        suggested[field] = value;
      }
    }
    for (const [k, v] of Object.entries(detect(draft.requirements || "")))
      if (!draft[k] || draft[k] === suggested[k]) {
        set(k, v || "");
        suggested[k] = v || "";
      }
    q("#brief").innerHTML = sources(draft).trim()
      ? "<h2>Job checklist preview</h2><p>" +
        esc(
          [
            draft.code || "JC number missing",
            draft.agency || "Department missing",
            draft.title || "Working title missing",
          ].join(" · "),
        ) +
        "</p>" +
        "<p>" +
        (draft.duty
          ? "Duties found. Check the separate duty statement for more detail."
          : "Duties missing. Add the duty statement below.") +
        " " +
        (draft.soqInstructions
          ? "Review the SOQ box below for all questions and formatting rules."
          : "No SOQ text found. Check the posting and attachments.") +
        "</p>" +
        (draft.supplementInstructions
          ? "<p>Supplemental form found. Check the original attachment for checkboxes and required formatting.</p>"
          : "") +
        "<h3>Requirements found</h3><p>Confirm each item below. Create a job copy to track completion.</p>" +
        suggestions
          .filter(
            (x) =>
              x.hits.length ||
              x.key === "application" ||
              x.key === "eligibility",
          )
          .map((x) => "<p>" + esc(x.label) + " · " + esc(x.status) + "</p>")
          .join("") +
        summary(draft)
      : "";
    q("#signals").innerHTML =
      "<h3>Instructions to verify</h3>" +
      (clues(sources(draft))
        .map((x) => "<p>" + esc(x) + "</p>")
        .join("") ||
        "No matching instructions found. Check links and attachments.");
    const urls = [
      ...new Set([
        ...(draft.links || []),
        ...(sources(draft).match(/https:\/\/[^\s<>"]+/g) || []),
      ]),
    ].filter((u) => /^https:\/\//i.test(u));
    q("#links").innerHTML = urls
      .map(
        (u) =>
          '<p><a target="_blank" rel="noreferrer" class="text" href="' +
          esc(u) +
          '">' +
          esc(u) +
          "</a> · " +
          (draft.loaded?.includes(u)
            ? "Read · verify text"
            : "Check separately") +
          "</p>",
      )
      .join("");
  }
  scan();
  for (const key of [
    "requirements",
    "duty",
    "extra",
    "soqInstructions",
    "supplementInstructions",
  ]) {
    q('[data-field="' + key + '"]').addEventListener("input", () => {
      if (key !== "requirements") suggested[key] = undefined;
      scan();
      msg.textContent =
        "Updated the job summary and requirements below the posting.";
    });
  }
  q("#scan").onclick = () => {
    scan();
    q("#brief").scrollIntoView();
  };
  const remember = (links) =>
    (draft.links = [
      ...new Set([...(draft.links || []), ...links.map((x) => x[0])]),
    ]);
  async function run(work) {
    const group = main.querySelectorAll("button,input,textarea,select");
    group.forEach((e) => (e.disabled = true));
    msg.textContent = "Reading sources…";
    try {
      await work();
      scan();
      msg.textContent =
        "Review the extracted text. " +
        (draft.unread?.length
          ? "Could not read " +
            draft.unread.join(", ") +
            ". Open the source links below and paste missing text."
          : "Check for missing attachments and scanned pages.");
    } catch (e) {
      msg.textContent =
        e.message + " Check the source and paste any missing text.";
    } finally {
      group.forEach((e) => (e.disabled = false));
    }
  }
  main.querySelectorAll("[data-load]").forEach(
    (el) =>
      (el.onchange = () =>
        run(async () => {
          const k = el.dataset.load,
            f = el.files[0],
            r = await readFile(f);
          remember(r.links);

          set(k, [draft[k], r.text].filter(Boolean).join("\n"));
        })),
  );
  q("#read").onclick = () =>
    run(async () => {
      const input = (draft.url || "").trim();
      const jc =
        input.match(/^(?:JC[- ]?)?(\d{5,7})$/i) ||
        input.match(/[?&]jcid=(\d+)/i);
      if (!jc && !/^https:\/\//i.test(input)) {
        if (draft.requirements?.trim()) return;
        throw Error("Enter a public link or JC number.");
      }
      if (jc)
        set(
          "url",
          "https://calcareers.ca.gov/CalHrPublic/Jobs/JobPostingPrint.aspx?jcid=" +
            jc[1],
        );
      const r = await fetchSource(draft.url);
      if (!/JC[- ]\d+|Job Description and Duties/i.test(r.text))
        throw Error("No readable job posting found.");
      if (
        draft.requirements &&
        !confirm(
          "Replace posting text? Check existing fields and attachments for consistency.",
        )
      )
        return;
      set("requirements", r.text);
      remember(r.links);
      draft.employerInfo = "";
      const official =
        r.links.find(
          ([url, name]) =>
            /department website/i.test(name) &&
            !url.includes("calcareers.ca.gov"),
        )?.[0] ||
        (/Department of Consumer Affairs/i.test(r.text.slice(0, 250))
          ? "https://www.dca.ca.gov/about_us/"
          : null);
      draft.employerUrl = official;
      if (official)
        try {
          const page = await fetchSource(official);
          draft.employerInfo =
            page.text
              .split(/\n/)
              .find(
                (x) =>
                  x.length > 60 &&
                  /mission|protects|serves|responsible for/i.test(x),
              )
              ?.slice(0, 370) || "";
        } catch {}
      const todo = r.links
        .filter(([u, name]) =>
          /duty|question|supplement|qualification|attachment|\.pdf|specification|soq|exam bulletin|speccrossref/i.test(
            name + " " + u,
          ),
        )
        .slice(0, 6);
      const results = await Promise.allSettled(
        todo.map(([url]) => fetchSource(url)),
      );
      draft.unread = todo
        .filter((_, i) => results[i].status !== "fulfilled")
        .map(([url, name]) => name || url);
      results.forEach((item, i) => {
        const [url, name] = todo[i];
        if (item.status !== "fulfilled" || draft.loaded?.includes(url)) return;
        const k = /duty/i.test(name)
          ? "duty"
          : /supplement/i.test(name)
            ? "supplementInstructions"
            : "extra";
        if (k === "supplementInstructions")
          (draft.supplementLinks ??= []).push(url);
        if (k === "duty") draft.dutyLinks = [...(draft.dutyLinks || []), url];
        set(k, [draft[k], name, item.value.text].filter(Boolean).join("\n"));
        remember(item.value.links);
        (draft.loaded ??= []).push(url);
      });
    });
  const urlBox = q('[data-field="url"]');
  let scheduled;
  urlBox.addEventListener("paste", (e) => {
    const text = e.clipboardData?.getData("text/plain")?.trim();
    if (
      !text ||
      !/\n|job description and duties|job posting:|working title:/i.test(text)
    )
      return;
    e.preventDefault();
    clearTimeout(scheduled);
    if (
      draft.requirements &&
      !confirm(
        "Replace the full posting? Check separately added documents before saving.",
      )
    )
      return;
    set("url", "");
    set("requirements", text);
    scan();
    msg.textContent =
      "Posting added. Check the details and requirements below.";
    q("#brief").scrollIntoView();
  });
  urlBox.addEventListener("input", () => {
    clearTimeout(scheduled);
    const input = urlBox.value.trim();
    if (
      /^(?:JC[- ]?)?\d{5,7}$/i.test(input) ||
      /[?&]jcid=\d{5,7}/i.test(input)
    ) {
      msg.textContent = "Looking up this posting…";
      scheduled = setTimeout(() => {
        if (urlBox.isConnected && !draft.requirements) q("#read").click();
      }, 550);
    } else
      msg.textContent = "Choose Read posting and links to import a public URL.";
  });
  q("#read").addEventListener("click", () => clearTimeout(scheduled));
  urlBox.onkeydown = (e) => {
    if (e.key === "Enter") q("#read").click();
  };
  q("#create").onclick = async () => {
    if (draft.url && !draft.requirements) {
      await q("#read").onclick();
      if (!draft.requirements) {
        msg.scrollIntoView();
        return;
      }
    }
    scan();
    if (!draft.title?.trim()) return alert("Enter a working title.");
    const auto = q("#draftAI").checked;
    if (!fresh && postingFor(draft) !== postingFor(j)) delete j.draftProgress;
    if (
      draft.soqGuide &&
      draft.soqGuide.prompts === j.soqInstructions &&
      draft.soqInstructions !== j.soqInstructions
    )
      draft.soqGuide.prompts = draft.soqInstructions;
    if (fresh || auto) draft.manualDrafts = !auto;
    if (fresh)
      s.jobs.unshift(copyJob(s.master, { ...draft, resume: s.resume }));
    else Object.assign(j, draft);
    const job = fresh ? s.jobs[0] : j;
    save();
    const button = q("#create");
    if (auto) {
      const route = location.hash;
      const connected = () => button.isConnected && route === location.hash;
      main
        .querySelectorAll("input,textarea,select,button")
        .forEach((el) => (el.disabled = true));
      const leave = document.createElement("button");
      leave.textContent = "Stop and open job";
      leave.onclick = () => go("job/" + (fresh ? 0 : id));
      button.after(leave);
      button.setAttribute("role", "status");
      button.textContent = "Job saved · Preparing duties…";
      await prepareDrafts(
        job,
        save,
        connected,
        (n, total) =>
          (button.textContent =
            "Preparing duties · " + n + " of " + total + " reviewed"),
      );
      if (!connected()) return;
    }
    go("job/" + (fresh ? 0 : id));
  };
}
