const heading =
  /^(?:job description and duties|duties(?: and responsibilities)?|duty statement|statement of qualifications(?:\s*\(SOQ\))?|SOQ)(?:\s+(?:instructions|questions|requirements))?\s*(?:[:–-]\s*|$)/i;
const boundary =
  /^(?:working conditions|minimum requirements|minimum qualifications|position details|additional documents|special requirements|application instructions|how to apply|required application package documents|address for|desirable qualifications|benefits|contact information|department information|equal opportunity|classification:|final filing date|work location:|job code:|working title:|you will find additional information|supplemental questionnaire)/i;
export function sections(text = "") {
  const result = { duty: "", soqInstructions: "" };
  let key = "";
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const match = line.match(heading);
    if (match) {
      key = /^(statement|soq)/i.test(line) ? "soqInstructions" : "duty";
      const rest = line.slice(match[0].length);
      if (rest) result[key] += rest + "\n";
    } else if (
      boundary.test(line) ||
      (/^(?:a |an |the )?(?:statement of qualifications|SOQ)\b/i.test(line) &&
        key === "duty")
    )
      key = "";
    else if (key) result[key] += line + "\n";
  }
  for (const k in result) result[k] = result[k].trim();
  if (!result.soqInstructions)
    result.soqInstructions = text
      .split(/\r?\n/)
      .filter(
        (l) =>
          /\bSOQ\b|statement of qualifications/i.test(l) &&
          !heading.test(l.trim()),
      )
      .join("\n")
      .trim();
  return result;
}
