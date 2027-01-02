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
    "<section><h2>1. Start with the posting</h2><p>Use a public CalCareers link, upload a PDF or paste the full posting. Only public URLs go to the reader. Files are read locally.</p>" +
    fields(draft, [["url", "Public posting link", "url"]]) +
    '<button id="read">Read posting and links</button><p role="status"></p><div id="links"></div>' +
    [
      ["requirements", "Full job posting"],
      ["duty", "2. Duty statement"],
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
          fields(draft, [[k, "Paste or check extracted text", "area"]]),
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
  function scan() {
    for (const [k, v] of Object.entries(detect(draft.requirements || "")))
      if (v && !draft[k]) set(k, v);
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
  q("#scan").onclick = () => {
    scan();
    q("#signals").scrollIntoView();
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
        "Review the extracted text. Scans, tables, long files and inaccessible links may need manual entry.";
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
          if (k === "duty") draft.dutyLinks = [...(draft.dutyLinks || []), url];
          set(k, [draft[k], r.text].filter(Boolean).join("\n"));
        })),
  );
  q("#read").onclick = () =>
    run(async () => {
      const r = await fetchSource(draft.url);
      if (
        draft.requirements &&
        !confirm(
          "Replace posting text? Check existing fields and attachments for consistency.",
        )
      )
        return;
      set("requirements", r.text);
      remember(r.links);
      const todo = r.links
        .filter(([u, name]) =>
          /duty|question|supplement|qualification|attachment|\.pdf|specification/i.test(
            name + " " + u,
          ),
        )
        .slice(0, 6);
      const results = await Promise.allSettled(
        todo.map(([url]) => fetchSource(url)),
      );
      results.forEach((item, i) => {
        const [url, name] = todo[i];
        if (item.status !== "fulfilled" || draft.loaded?.includes(url)) return;
        const k = /duty/i.test(name) ? "duty" : "extra";
        if (k === "duty") draft.dutyLinks = [...(draft.dutyLinks || []), url];
        set(k, [draft[k], name, item.value.text].filter(Boolean).join("\n"));
        remember(item.value.links);
        (draft.loaded ??= []).push(url);
      });
    });
  q("#create").onclick = async () => {
    scan();
    if (!draft.title?.trim()) return alert("Enter a working title.");
    const auto = q("#draftAI").checked;
    if (!fresh && postingFor(draft) !== postingFor(j)) delete j.draftProgress;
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
