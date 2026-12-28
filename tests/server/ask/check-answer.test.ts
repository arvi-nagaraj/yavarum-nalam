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

it.each([
  "It's okay to skip {M1} today.",
  "Give her {M1} now.",
  "She no longer takes {M1}.",
  "She doesn't need {M1}.",
  "Paati takes 2 tablets of {M1}.",
  "Paati takes two tablets of {M1}.",
  "Paati takes {M1} three times a day.",
  "Paati takes {M1} in the morning and at night.",
  "That looks good.",
])("refuses advice, an amount or a wrong time: %s", (answer) => {
  expect(isAllowed(answer)).toBe(false);
});

it.each([
  "Ask Dr. Kumar whether Paati should still take {M1}.",
  "Paati takes {M1}. Please ask Dr. Kumar before you change it.",
  "A doctor should say what to give her.",
  "Give her a call today.",
])("allows what leaves the choice to a doctor: %s", (answer) => {
  expect(isAllowed(answer)).toBe(true);
});

it("tells Amma and Ammamma apart", () => {
  const people = [
    createPerson("Amma", "Amlodipine", "M1"),
    createPerson("Ammamma", "Metformin", "M2"),
  ];
  const check = (answer: string) =>
    parseAnswer(JSON.stringify({ answer, next_questions: [] }), { ...facts, people }, blanks)
      .success;

  expect(check("Amma takes {M1} and Ammamma takes {M2}.")).toBe(true);
  expect(check("Ammamma takes {M1}.")).toBe(false);
  expect(check("Amma takes {M2} and Ammamma takes {M1}.")).toBe(false);
});

it("gives both doses when one name stands for two", () => {
  const paati = createPerson("Paati", "Metformin", "M1");
  const [morning] = paati.medicines;
  const people = [{ ...paati, medicines: [morning, { ...morning, id: "M2", taken: ["night"] }] }];
  const reply = JSON.stringify({ answer: "Paati takes Metformin.", next_questions: [] });

  expect(parseAnswer(reply, { ...facts, people }, blanks).data?.answer).toBe(
    "Paati takes {M1} and {M2}.",
  );
});
