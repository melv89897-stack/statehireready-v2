import { PDFDocument, StandardFonts } from "pdf-lib";
import { duration } from "./model.js";
const date = (s) =>
  s ? s.slice(5, 7) + "/" + s.slice(8, 10) + "/" + s.slice(2, 4) : "";
export async function fill678(bytes, m, j = {}) {
  const pdf = await PDFDocument.load(bytes),
    form = pdf.getForm(),
    font = await pdf.embedFont(StandardFonts.Helvetica);
  const warnings = [];
  function put(key, value) {
    if (!value) return;
    const text = String(value).trim();
    const f = form.getTextField("txt" + key);
    try {
      const { width, height } = f.acroField.getWidgets()[0].getRectangle();
      let size = 10;
      if (f.isMultiline()) {
        const lines = (n) =>
          text
            .split("\n")
            .reduce(
              (count, line) =>
                count +
                Math.max(
                  1,
                  Math.ceil(font.widthOfTextAtSize(line, n) / (width - 20)),
                ),
              0,
            );
        while (size > 7 && lines(size) * size * 1.35 > height - 2) size--;
        if (lines(size) * size * 1.35 > height - 2)
          warnings.push(key + " may overflow");
      } else {
        while (size > 7 && font.widthOfTextAtSize(text, size) > width - 5)
          size--;
        if (font.widthOfTextAtSize(text, size) > width - 5)
          warnings.push(key + " may overflow");
      }
      if (!f.acroField.getDefaultAppearance())
        f.acroField.setDefaultAppearance("/Helv 10 Tf 0 g");
      f.setFontSize(size);
      f.setText(text);
      f.updateAppearances(font);
    } catch {
      warnings.push(key + " needs manual entry");
    }
  }
  const parts = (m.name || "").trim().split(/\s+/);
  put("FirstName", parts[0]);
  if (parts.length > 1) put("LastName", parts.at(-1));
  if (parts.length > 2) put("MiddleInitial", parts[1][0]);
  for (const [k, v] of Object.entries({
    Email: m.email,
    Phone1: m.phone,
    Calcareer: m.calId,
    AddressStreet: m.street,
    AddressCity: m.city,
    AddressCounty: m.county,
    AddressState: m.state,
    AddressZip: m.zip,
    ExamTitle: [j.classification, j.title, j.code].filter(Boolean).join(" · "),
  }))
    put(k, v);
  if (["Yes", "No"].includes(m.school))
    form.getCheckBox("chkGrad#" + (m.school === "Yes" ? 0 : 1)).check();
  m.education.slice(0, 4).forEach((r, i) => {
    put("Univ" + (i + 1), r.institution);
    put("Course" + (i + 1), r.study);
    put(
      "Degree" + (i + 1),
      [r.degree, date(r.graduated)].filter(Boolean).join(" "),
    );
    if (r.system)
      put((r.system === "Semester" ? "Semes" : "Quart") + (i + 1), r.units);
  });
  [...m.experience]
    .sort((a, b) => (b.to || "9999").localeCompare(a.to || "9999"))
    .slice(0, 9)
    .forEach((r, i) => {
      const total = duration(
        r.from,
        r.to || new Date().toISOString().slice(0, 10),
      );
      for (const [k, v] of Object.entries({
        From: date(r.from),
        To: r.to ? date(r.to) : r.from ? "Present" : "",
        Job: r.title,
        SuperName: r.supervisor,
        Hours: r.hours,
        Company: r.company,
        SuperPhone: r.phone,
        Total: total === "Check date order" ? "" : total,
        Address: r.address,
        Duties: r.duties,
        Leaving: r.reason,
      }))
        put(k + (i + 1), v);
    });
  if (m.experience.length > 9 || m.education.length > 4)
    warnings.push(
      "Only nine jobs and four schools fit. Include remaining entries separately following posting instructions.",
    );
  return { bytes: await pdf.save({ updateFieldAppearances: false }), warnings };
}
export function formButton(root, m, j) {
  const area = document.createElement("aside");
  area.innerHTML =
    '<h3>Official STD 678</h3><button>Download filled STD 678 PDF</button><p role="status"></p><small>Open the editable PDF to finish unanswered state questions, check names, dates and text fit, and print. Sign and date paper applications. Verify the <a target="_blank" rel="noopener" href="https://calcareers.ca.gov/pdf/std678.pdf">current official form</a> against this July 2026 edition.</small>';
  root.append(area);
  const button = area.querySelector("button"),
    msg = area.querySelector("p");
  button.onclick = async () => {
    button.disabled = true;
    msg.textContent = "Filling the form in your browser…";
    try {
      const response = await fetch("./std678.pdf");
      if (!response.ok) throw Error();
      const { bytes, warnings } = await fill678(
        await response.arrayBuffer(),
        m,
        j,
      );
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([bytes], { type: "application/pdf" }),
      );
      a.download = (j?.code || "Master") + "-STD678.pdf";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      msg.textContent = warnings.length
        ? "Review before printing · " + warnings.join(" · ")
        : "Download prepared. Complete and review the remaining fields in your PDF reader.";
    } catch (e) {
      msg.textContent =
        "Couldn’t prepare the PDF. Open the official form below and use your saved answers.";
      console.error(e);
    } finally {
      button.disabled = false;
    }
  };
}
