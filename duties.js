const computer = /\b(?:computer|computor|files?|filing|spreadsheets?)\b/i;
export function dutyQuestions(text, role) {
  if (computer.test(text))
    return [
      ["Did you organize electronic files?", "Organized electronic files."],
      [
        "Did you enter or update records on a computer?",
        "Entered or updated records on a computer.",
      ],
      [
        "Did you prepare documents on a computer?",
        "Prepared documents on a computer.",
      ],
    ];
  return role.filter(
    ([, line]) =>
      !(
        line.includes("agreed prices") &&
        /invoices?[^.!?]*(?:quotes|prices|pricing)/i.test(text)
      ),
  );
}
export function rewriteDuty(text) {
  return text
    .replace(
      /(^|[.!?]\s+|\n)(?:i\s+)?(?:did|do|handled)\s+(?:(?:a lot|lots)\s+(?:of|od)\s+)?comput(?:er|or)\s+wor[kj](?:\s+(?:and|&)\s+(files?|filing))?(?=\s*(?:[.!?]|$|\n))/gi,
      (_, start, files) =>
        start +
        (files
          ? "Performed computer tasks and handled files"
          : "Performed computer tasks"),
    )
    .replace(
      /(^|[.!?]\s+)(?:i )?(?:did |handled )?data entry\b/gi,
      "$1Entered data",
    )
    .replace(/(^|[.!?]\s+)(?:i )?used excel\b/gi, "$1Used Microsoft Excel");
}

export function vagueComputer(text) {
  return /^(?:i\s+)?(?:work(?:ed|ing)?\s+(?:ion|on|with)|use[d]?)\s+(?:(?:a|the|my)\s+)?computers?[.!]?$/i.test(
    text.trim(),
  );
}
export function combineDuties(base, items) {
  const seen = new Set();
  const parts = [base, ...items]
    .flatMap((x) => x.split(/(?<=[.!?])\s+/))
    .filter((x) => {
      const id = x
        .trim()
        .toLowerCase()
        .replace(/[.!?]$/, "");
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  const specific = parts.some(
    (x) =>
      !vagueComputer(x) &&
      /\b(?:on a computer|electronic files|computer tasks|Microsoft Excel)\b/i.test(
        x,
      ),
  );
  let generic = false;
  return parts
    .filter((x) => {
      if (!vagueComputer(x)) return true;
      if (specific || generic) return false;
      generic = true;
      return true;
    })
    .map((x) => (vagueComputer(x) ? "Worked on computers." : x))
    .join(" ");
}
