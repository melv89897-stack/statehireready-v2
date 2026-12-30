import { showCount } from "./counts.js";
import {
  createIcons,
  House,
  Files,
  BriefcaseBusiness,
  GraduationCap,
  FileText,
  ArrowRight,
  Plus,
  ChevronRight,
  Check,
  ClipboardList,
  Search,
  ShieldCheck,
  PenLine,
  BookOpen,
  CalendarDays,
  Trash2,
  ArrowUpRight,
  Layers,
  Sun,
  Printer,
} from "lucide";
export function icons() {
  createIcons({
    icons: {
      House,
      Files,
      BriefcaseBusiness,
      GraduationCap,
      FileText,
      ArrowRight,
      Plus,
      ChevronRight,
      Check,
      ClipboardList,
      Search,
      ShieldCheck,
      PenLine,
      BookOpen,
      CalendarDays,
      Trash2,
      ArrowUpRight,
      Layers,
      Sun,
      Printer,
    },
  });
}
export const icon = (n) => '<i data-lucide="' + n + '"></i>';
export const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const link = (path, label, cls = "btn") =>
  `<a class="${cls}" href="#${path}">${label}</a>`;
export function fields(obj, defs, prefix = "") {
  return defs
    .map(([key, label, type = "text", limit]) => {
      const value = esc(obj[key]),
        attr = 'data-field="' + prefix + key + '"';
      const input =
        type === "area"
          ? `<textarea ${attr} ${limit ? "maxlength=" + limit : ""}>${value}</textarea>`
          : Array.isArray(type)
            ? `<select ${attr}><option value="">Choose…</option>${type.map((x) => "<option " + (obj[key] === x ? "selected" : "") + ">" + esc(x) + "</option>").join("")}</select>`
            : `<input type="${type}" ${attr} value="${value}" ${limit ? "maxlength=" + limit : ""}>`;
      return `<label class="${type === "area" ? "wide" : ""}">${label}${input}${limit || type === "area" ? '<small class="count"></small>' : ""}</label>`;
    })
    .join("");
}
export function bind(obj, save) {
  function update(el) {
    const out = el.nextElementSibling;
    if (out?.matches(".count"))
      showCount(out, el.value, el.maxLength, obj[el.dataset.field + "Words"]);
  }
  document.querySelectorAll("[data-field]").forEach(update);
  document.querySelectorAll("[data-field]").forEach(
    (el) =>
      (el.oninput = () => {
        const path = el.dataset.field.split("."),
          k = path.pop();
        path.reduce((a, b) => a[b], obj)[k] = el.value;
        update(el);
        if (k.endsWith("Words"))
          update(
            document.querySelector('[data-field="' + k.slice(0, -5) + '"]'),
          );
        save();
      }),
  );
}
