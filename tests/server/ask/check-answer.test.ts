import { expect, it } from "vitest";
import { keepSafeQuestions, parseAnswer } from "@/server/ask/check-answer";
import type { AnswerFacts, PersonFacts } from "@/server/sarvam/request-answer";

function createPerson(name: string, medicine: string, label: string): PersonFacts {
  return {
    id: name,
    name,
    relation_to_asker: null,
    is_asker: false,
    last_call: null,
    notes: [],
    medicines: [
      {
        id: label,
        name: medicine,
        for: null,
        taken: ["morning"],
        doctor: "Dr. Kumar",
        prescribed_on: "15 December",
        has_caution: false,
      },
    ],
    tests: [],
  };
}

const facts: AnswerFacts = {
  today: "2026-12-27",
  people: [createPerson("Paati", "Amlodipine", "M1"), createPerson("Appa", "Metformin", "M2")],
  about: null,
  earlier_question: null,
  earlier_shown: [],
  question: "What does everyone take?",
};
const blanks = { M1: "Amlodipine 5 mg", M2: "Metformin 500 mg" };

const isAllowed = (answer: string, needed: string[] = []) =>
  parseAnswer(JSON.stringify({ answer, next_questions: [] }), facts, blanks, needed).success;

it("refuses a medicine given to the wrong person", () => {
  expect(isAllowed("Paati takes {M1}. Appa takes {M2}.")).toBe(true);
  expect(isAllowed("Appa takes {M1}.")).toBe(false);
});

it("refuses an answer that leaves out a medicine it had to name", () => {
  expect(isAllowed("Paati takes {M1}.", ["M1", "M2"])).toBe(false);
});

it("offers no next question that the records can't answer", () => {
  const questions = [
    "What does everyone take",
    "What did Dr. Kumar say about Paati?",
    "What is the result of Metformin for Appa?",
    "When does Paati take Amlodipine?",
  ];

  expect(keepSafeQuestions(questions, facts)).toEqual(["When does Paati take Amlodipine?"]);
});
