import test from "node:test";
import assert from "node:assert/strict";
import { nextQuestion } from "./interview.js";
test("move past software question and prioritize scheduling in target job", () => {
  const history = [
    { question: "Which software did you use?", answer: "Excel" },
  ];
  assert.match(
    nextQuestion(
      "What programs were you using?",
      history,
      "Scheduled visits and called clients",
      "Coordinate property appointments",
    ),
    /schedule/,
  );
  assert.equal(
    nextQuestion("Who confirmed visits?", history, "Scheduled visits", ""),
    "Who confirmed visits?",
  );
});
