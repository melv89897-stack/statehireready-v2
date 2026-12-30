import { wordCount } from "./counts.js";
export function answerCounts(text, limit) {
  const sections = text
    .split(/(?=^\s*\d+[.)]\s+)/m)
    .map((x) => x.trim())
    .filter((x) => /^\d+[.)]\s+/.test(x));
  if (!sections.length)
    return "Start each response on a new line with 1. or 2. to see individual counts.";
  return (
    sections
      .map((section) => {
        const n = wordCount(section.replace(/^\d+[.)]\s+/, ""));
        return (
          section.match(/^\d+/)[0] +
          ". " +
          n +
          " words" +
          (limit > 0 && n > limit ? " · " + (n - limit) + " over limit" : "")
        );
      })
      .join("\n") +
    "\nIncludes any repeated prompt text. Verify how the posting counts prompts."
  );
}
