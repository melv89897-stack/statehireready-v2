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

export function promptsFor(j) {
  const source = j.soqGuide?.prompts ?? j.soqInstructions ?? "";
  const matches = [
    ...source.matchAll(/^[ \t]*(?:question\s+)?(\d{1,2})[.):]\s+([^\n]+)/gim),
  ];
  return matches.map((m, i) => ({
    number: m[1],
    text: source.slice(m.index, matches[i + 1]?.index).trim(),
  }));
}
export function promptNotes(j) {
  return promptsFor(j)
    .map(({ text }) => ({ question: text, answer: j.soqNotes?.[text]?.trim() }))
    .filter((x) => x.answer);
}
export function missingAnswers(j) {
  const prompts = promptsFor(j);
  if (!j.soq?.trim() || prompts.length < 2) return [];
  const answered = new Set(
    j.soq
      .split(/(?=^[ \t]*(?:question\s+)?\d+[.):]\s+)/im)
      .map((s) => s.trim().match(/^(?:question\s+)?(\d+)[.):]\s+\S/i)?.[1]),
  );
  return prompts.filter((p) => !answered.has(p.number)).map((p) => p.number);
}
