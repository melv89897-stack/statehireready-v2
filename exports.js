import { jsPDF } from "jspdf";
import { Document, Packer, Paragraph, TextRun, AlignmentType } from "docx";
export function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export async function renderDocument(body, format) {
  const size = Number(format.size || 12),
    margin = 72 * Number(format.margin || 1),
    line = size * Number(format.spacing || 1.15);
  if (
    size < 8 ||
    size > 24 ||
    margin < 18 ||
    margin > 144 ||
    line < size ||
    line > size * 3
  )
    throw Error("Use 8–24 pt, 0.25–2 inch margins and spacing from 1 to 3.");
  if (!body.trim()) throw Error("Add text before exporting.");
  if (
    /[^\x09\x0a\x0d\x20-\xff\u2010-\u2022\u2026]/.test(
      body + (format.header || ""),
    )
  )
    throw Error(
      "This PDF font may lose characters. Export Word or change unsupported symbols.",
    );
  const pdf = new jsPDF({ unit: "pt", format: "letter" }),
    width = 612 - 2 * margin;
  pdf.setFont(format.font === "Times New Roman" ? "times" : "helvetica");
  pdf.setFontSize(size);
  let y = 0;
  function page() {
    y = margin + size;
    if (format.header) {
      if (pdf.getTextWidth(format.header) > width)
        throw Error("Shorten the header.");
      pdf.text(format.header, 612 - margin, y, { align: "right" });
      y += line * 1.5;
    }
  }
  page();
  for (const raw of body.split("\n")) {
    for (const row of pdf.splitTextToSize(raw || " ", width)) {
      if (y > 792 - margin - size * 0.25) {
        pdf.addPage();
        page();
      }
      pdf.text(row, margin, y);
      y += line;
    }
  }
  const data = pdf.output("arraybuffer");
  const reader = await import("pdfjs-dist/build/pdf.mjs");
  reader.GlobalWorkerOptions.workerSrc = "./pdf.worker.min.mjs";
  const doc = await reader.getDocument({
    data: data.slice(0),
    isEvalSupported: false,
  }).promise;
  let overflow = false,
    text = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const p = await doc.getPage(i);
    for (const item of (await p.getTextContent()).items) {
      const x = item.transform[4],
        y = item.transform[5];
      text += item.str;
      if (
        x < margin - 1 ||
        x + item.width > 612 - margin + 1 ||
        y < margin ||
        y > 792 - margin
      )
        overflow = true;
    }
  }
  const pages = doc.numPages;
  await doc.destroy();
  const strip = (v) => v.replace(/\s/g, "");
  if (format.header) text = strip(text).replaceAll(strip(format.header), "");
  return {
    blob: new Blob([data], { type: "application/pdf" }),
    pages,
    overflow,
    missing: strip(text) !== strip(body),
  };
}
export async function word(body, f) {
  const margin = 1440 * Number(f.margin || 1);
  const run = (text) =>
    new TextRun({
      text,
      size: 2 * Number(f.size || 12),
      font: f.font || "Arial",
    });
  const children = body
    .split("\n")
    .map(
      (text) =>
        new Paragraph({
          children: [run(text)],
          spacing: { line: 240 * Number(f.spacing || 1.15), after: 0 },
        }),
    );
  const { Header } = await import("docx");
  return Packer.toBlob(
    new Document({
      sections: [
        {
          properties: {
            page: {
              margin: {
                left: margin,
                right: margin,
                top: margin,
                bottom: margin,
                header: margin / 2,
              },
              size: { width: 12240, height: 15840 },
            },
          },
          headers: f.header
            ? {
                default: new Header({
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.RIGHT,
                      children: [run(f.header)],
                    }),
                  ],
                }),
              }
            : undefined,
          children,
        },
      ],
    }),
  );
}
