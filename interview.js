function topics(text) {
  return new Set(
    text
      .toLowerCase()
      .replace(
        /\b(?:software|applications?|programs?|tools?|systems?)\b/g,
        "tool",
      )
      .replace(
        /\b(?:used?|using|did|do|does|you|your|which|what|were|the|to|for|on|with|a|an|any|can|could|please|of|at|in|and|tell|me|about|specific|kind|type|types|this|that|work|job)\b/g,
        " ",
      )
      .match(/[a-z0-9]+/g) || [],
  );
}
export function repeated(question, history) {
  const a = topics(question);
  return (
    !question?.trim() ||
    history.some(({ question: old }) => {
      const b = topics(old);
      const common = [...a].filter((x) => b.has(x)).length;
      return (
        common >= 0.75 * Math.max(a.size, b.size) ||
        (a.has("tool") && b.has("tool") && Math.min(a.size, b.size) === 1)
      );
    })
  );
}
export function nextQuestion(candidate, history, original, posting) {
  if (!repeated(candidate || "", history)) return candidate.trim();
  const facts = [
    original,
    ...history.filter((x) => !x.skipped).map((x) => x.answer),
  ].join(" ");
  const alternatives = [
    [
      /clients?|customers?|homeowners?|calls?|phones?/i,
      "What did you discuss with people who contacted you?",
    ],
    [
      /estimates?|quotes?|invoices?|bills?/i,
      "How did you check the amounts or details you worked with?",
    ],
    [
      /schedul|appointments?|deadlines?/i,
      "How did you handle a change to the schedule?",
    ],
    [
      /files?|records?|documents?/i,
      "How did you keep records organized and up to date?",
    ],
    [/computer|spreadsheet|data entry/i, "Which software did you use?"],
  ]
    .filter(([re]) => re.test(facts))
    .sort(([a], [b]) => Number(b.test(posting)) - Number(a.test(posting)))
    .map(([, q]) => q);
  return (
    [
      ...alternatives,
      "What did you do when something needed correcting?",
      "Who used the work you completed?",
      "What was the result of one task you described?",
      "How often did you handle that task?",
      "What other duty would you like to include?",
    ].find((q) => !repeated(q, history)) || ""
  );
}
