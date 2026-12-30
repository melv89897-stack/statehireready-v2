import { propose } from "./prompts.js";
import { esc } from "./ui.js";
const commute = [
  /^(?:had (?:a ?hard (?:time|toime)|difficulty|trouble) getting to work|getting to work was (?:hard|difficult)|hard to get to work)$/,
  "Left because getting to work was difficult.",
  "Optional — what made getting to work difficult?",
  "This keeps the reason general without assuming what happened.",
];
const rules = [
  commute,
  [
    /^(?:moved?|relocated?|had to move|left to relocate|moving) (?:out of state|to (?:a different|another) state)$/,
    "Left the position to relocate out of state.",
    "Did you leave because you moved to another state?",
    "It connects your move to leaving the position without adding personal details.",
  ],
  [
    /^(?:went to|took|got|started|accepted|left for|left to take|left to accept) (?:a |another |a new |a different )(?:job|position|role)$/,
    "Accepted another position.",
    "Did you accept a different job?",
    "It explains the job change directly without making claims about pay or promotion.",
  ],
  [
    /^(?:moved|relocated|moved away)$/,
    "Left the position due to relocation.",
    "Did moving cause you to leave this job?",
    "This describes the move without assuming where you went.",
  ],
  [
    /^(?:went back to|returned to|left for|left to focus on) (?:college|school)$/,
    "Left to continue my education.",
    "Did you leave to continue your education?",
    "This explains the purpose without assuming a degree or schedule.",
  ],
  [
    /^(?:company|business|store) (?:closed|shut down|went out of business)$/,
    "Employment ended when the business closed.",
    "Did the business close?",
    "It explains what ended the employment.",
  ],
  [
    /^(?:was )?laid off$/,
    "Employment ended due to a layoff.",
    "Was your position affected by a layoff?",
    "It keeps the reason factual without guessing why the layoff happened.",
  ],
  [
    /^(?:my )?(?:temp|temporary) (?:job|assignment) ended$/,
    "Temporary assignment ended.",
    "Did your temporary assignment end?",
    "This states the type of assignment and why it ended.",
  ],
];
export function reasonFor(value) {
  const normalized = value
    .toLowerCase()
    .trim()
    .replace(/[.!]+$/, "")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^i /, "")
    .replace(/^the /, "");
  return rules.find(([pattern]) => pattern.test(normalized));
}
export function reasonPrompt(box, field, mode, review) {
  const value = field.value.trim(),
    rule = reasonFor(value);
  function clarifyCommute(text) {
    const options = [
      ["Transportation problems", "Left due to transportation difficulties."],
      ["Long commute", "Left because the commute was too long."],
      ["Schedule conflict", "Left due to a scheduling conflict."],
      ["Keep it general", commute[1]],
    ];
    const input = reply(commute[2]);
    review([commute[1]], true, commute[3]);
    input.placeholder = "Or type your full reason here";
    const choices = document.createElement("div");
    choices.className = "choices";
    input.parentElement.before(choices);
    for (const [label, draft] of options) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.onclick = () =>
        review(
          [draft],
          false,
          "Check that this describes why you left. You can edit the draft.",
        );
      choices.append(button);
    }
    const note = document.createElement("p");
    note.textContent = "You wrote “" + text + "”";
    choices.before(note);
    const preview = document.createElement("strong");
    preview.textContent = "Suggested wording • " + commute[1];
    note.after(preview);
    input.addEventListener("input", () => preview.remove());
    choices.addEventListener("click", () => preview.remove());
    choices.before(input.parentElement.firstChild);
    input.setAttribute("aria-label", "Your full reason for leaving");
  }
  function reply(question) {
    box.innerHTML = `<label>${esc(question)}
      <input data-answer placeholder="Type your answer here" autocomplete="off"></label>
      <small>Give the full reason in your own words. You’ll review it before anything changes.</small>
      <button type="button" disabled>Send answer</button>`;
    const answer = box.querySelector("input");
    const send = box.querySelector("button");
    const out = box.parentElement.querySelector(".review");
    answer.oninput = () => {
      send.disabled = !answer.value.trim();
      out.replaceChildren();
    };
    answer.onkeydown = (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        send.click();
      }
    };
    send.onclick = () => {
      const text = answer.value.trim();
      const match = reasonFor(text);
      if (match === commute && mode === 1) return clarifyCommute(text);
      if (match) review([match[1]], false, match[3]);
      else
        review(
          [propose(text, [], "reason")],
          false,
          "I didn’t recognize this reason. I checked basic wording only. Edit the draft to include any details you want to keep.",
        );
    };
    return answer;
  }
  if (rule === commute && mode === 1) return clarifyCommute(value);
  if (!rule) {
    reply(
      value
        ? "What made you leave this job? Was it the end of the job or a change in your situation?"
        : "Why did you leave this job?",
    );
    return;
  }
  const [, draft, question, why] = rule;
  const show = () => review([draft], true, why);
  if (mode === 0) {
    box.innerHTML =
      "<small>Draft based on your reason. Edit below before applying.</small>";
    show();
    return;
  }
  if (mode === 1) {
    box.innerHTML =
      "<h3>" +
      esc(question) +
      '</h3><div class="choices"><button>Yes, show a draft</button><button>Let me clarify</button></div>';
    box.querySelector("button").onclick = show;
    box.querySelector("button:last-child").onclick = () => {
      box.parentElement.querySelector(".review").replaceChildren();
      reply("What was your reason for leaving?").focus();
    };
    return;
  }
  box.innerHTML =
    "<p>Keep your own wording, or compare it with a professional alternative.</p><button>Review wording</button>";
  box.querySelector("button").onclick = show;
}
