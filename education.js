import { readFile } from "./intake.js";
import { esc } from "./ui.js";
export function courses(root) {
  const el = document.createElement("aside");
  root.append(el);
  el.innerHTML =
    '<details><summary>Review transcript courses</summary><p>Choose a text PDF or TXT for this school. The file stays on your device. Only the courses you add are saved in browser storage. Check for student IDs before adding text.</p><input type="file" accept=".txt,.pdf" aria-label="Transcript"><div role="status"></div></details>';
  const input = el.querySelector("input"),
    out = el.querySelector("[role=status]"),
    target = root.querySelector("textarea");
  input.onchange = async () => {
    if (!input.files.length) return;
    out.textContent = "Looking for course codes…";
    try {
      const { text } = await readFile(input.files[0]);
      const rows = [
        ...new Set(
          text
            .split(/\n/)
            .map((v) => v.trim())
            .filter(
              (x) =>
                /^[A-Z]{2,9}[- ]?\d{1,4}[A-Z]?\s+.{2,}/i.test(x) &&
                !/student|birth|ssn/i.test(x),
            ),
        ),
      ];
      out.innerHTML =
        "<p>" +
        rows.length +
        " possible course lines. Select and edit only verified courses. Check transferred and repeated courses separately. Units are unchanged.</p>" +
        rows
          .map((v) => '<label><input type="checkbox"> ' + esc(v) + "</label>")
          .join("") +
        "<details><summary>Compare extracted text</summary><p>" +
        esc(text) +
        "</p></details><label>Approved course names and projects<textarea></textarea></label><button>Add to this school</button>";
      const selected = out.querySelector("textarea");
      out.querySelectorAll("input").forEach(
        (b, i) =>
          (b.onchange = () => {
            const lines = selected.value
              .split("\n")
              .filter((v) => v && v !== rows[i]);
            if (b.checked) lines.push(rows[i]);
            selected.value = lines.join("\n");
          }),
      );
      out.querySelector("button").onclick = () => {
        target.value = [
          ...new Set(
            [target.value, selected.value]
              .join("\n")
              .split("\n")
              .map((v) => v.trim())
              .filter(Boolean),
          ),
        ].join("\n");
        target.oninput();
        out.textContent =
          "Course list updated. Add any Excel analysis, proposals, research or presentations you personally completed.";
        input.value = "";
      };
    } catch {
      out.textContent =
        "Unable to read text. Enter confirmed courses manually.";
    }
  };
}
