import { combineDuties, rewriteDuty } from "./duties.js";
// Each entry is a memory cue and a draft sentence. Only explicit selections count.
const groups = [
  [
    /cashier|retail|store|sales associate/i,
    [
      [
        "Did you compare invoices with deliveries?",
        "Compared vendor invoices with merchandise received.",
      ],
      [
        "Did you investigate register differences?",
        "Investigated cash register shortages and overages.",
      ],
      [
        "Did you train new employees?",
        "Trained new employees on store procedures.",
      ],
    ],
  ],
  [
    /customer|reservation|call center/i,
    [
      [
        "Did you explain policies to customers?",
        "Explained policies and procedures to customers.",
      ],
      [
        "Did you research billing problems?",
        "Investigated customer billing discrepancies.",
      ],
      [
        "Did you document how complaints were resolved?",
        "Recorded customer complaints and their resolutions.",
      ],
    ],
  ],
  [
    /warehouse|mailing|shipping/i,
    [
      [
        "Did you check orders before shipping?",
        "Checked completed shipments against order requirements.",
      ],
      [
        "Did you verify postage?",
        "Verified postage calculations before mailing.",
      ],
      ["Did you track shipments?", "Maintained records of outgoing shipments."],
    ],
  ],
  [
    /assembly|production|manufactur/i,
    [
      [
        "Did you check parts against written specifications?",
        "Checked components against written specifications.",
      ],
      [
        "Did you report defective parts?",
        "Reported defective components to supervisors.",
      ],
      [
        "Did you track production totals?",
        "Tracked daily production quantities.",
      ],
    ],
  ],
  [
    /office|analyst|accounting|administrat/i,
    [
      [
        "Did you compare invoices with agreed prices?",
        "Verified invoice amounts against agreed prices.",
      ],
      [
        "Did you use Excel to track expenses?",
        "Tracked expenses in Microsoft Excel.",
      ],
      [
        "Did you recommend changes to management?",
        "Recommended process improvements to management.",
      ],
    ],
  ],
  [
    /.*/,
    [
      ["Did you maintain records?", "Maintained records of completed work."],
      [
        "Did you coordinate tasks with coworkers?",
        "Coordinated assignments with team members.",
      ],
      [
        "Did you explain procedures to others?",
        "Explained work procedures to colleagues.",
      ],
    ],
  ],
];
const leaving = [
  [
    "Did you leave the job to focus on school?",
    "Left to focus on my education.",
  ],
  ["Did your temporary assignment end?", "Temporary assignment ended."],
  ["Did the business close?", "The business closed."],
  ["Did you accept another position?", "Accepted another position."],
];
export function prompts(title, key) {
  return key === "reason"
    ? leaving
    : groups.find(([pattern]) => pattern.test(title || ""))[1];
}
export function polish(text) {
  return text
    .trim()
    .replace(/[ \t]+/g, " ")
    .replace(/\s+([,.])/g, "$1")
    .replace(/\brecieved\b/gi, "received")
    .replace(/\binvocies\b/gi, "invoices")
    .replace(/\bcustome[r]?s? service\b/gi, "customer service")
    .replace(
      /^i (?=(reviewed|checked|managed|processed|prepared|trained|left|worked)\b)/i,
      "",
    )
    .replace(/^./, (c) => c.toUpperCase())
    .replace(/([^.!?])$/, "$1.");
}
export function propose(original, selected, key) {
  const base = polish(key === "duties" ? rewriteDuty(original) : original);
  if (key === "duties") return combineDuties(base, selected);
  if (key === "reason" && selected.length) return selected[0];
  return [
    base,
    ...selected.filter((x) => !base.toLowerCase().includes(x.toLowerCase())),
  ]
    .filter(Boolean)
    .join(" ");
}
