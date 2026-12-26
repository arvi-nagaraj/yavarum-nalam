// Puts an answer into the asker's own language. Whatever Sarvam does, there is always an answer:
// our own plain sentence is used when Sarvam's is late, missing or fails a check.

import {
  BLANK_MEANINGS,
  describeCautions,
  type AnswerFacts,
  type BlankName,
} from "@/server/ask/answer-facts";
import { fillBlanks, fillNextQuestion, fillSentence } from "@/server/ask/check-wording";
import { parseWording, requestWording } from "@/server/sarvam/request-wording";
import type { ListAnswer } from "@/shared/schemas/ask";

const MOST_NEXT_QUESTIONS = 2;

type AskedAbout = {
  question: string;
  facts: AnswerFacts;
  /** Every medicine the family has saved, so Sarvam can't name one itself. */
  medicineNames: string[];
  hasMedicines: boolean;
  hasResults: boolean;
  /** A test can keep the reply, so it is paid for once. */
  ask?: typeof requestWording;
};

export async function wordAnswer(answer: ListAnswer, asked: AskedAbout): Promise<ListAnswer> {
  const { question, facts, medicineNames, ask = requestWording } = asked;
  const reply = await ask({
    question,
    plainAnswer: facts.plainAnswer,
    blanks: Object.fromEntries(
      Object.keys(facts.blanks).map((name) => [name, BLANK_MEANINGS[name as BlankName]]),
    ),
    mustUse: facts.mustUse,
    canAskNext: listNextQuestions(asked),
  }).catch(() => "");
  const wording = parseWording(reply).data;
  const sentence =
    wording &&
    fillSentence({ language: wording.language, text: wording.answer }, facts, medicineNames);

  if (!wording || !sentence) {
    // The sentence itself stays out of the log, because it repeats what was asked.
    console.warn(`answer wording not used: ${wording ? "failed a check" : "no valid reply"}`);
    const plainSentence = fillBlanks(facts.plainAnswer, facts, "en") ?? answer.sentence;
    return { ...answer, sentence: plainSentence + describeCautions(facts, "en") };
  }

  const nextQuestions = wording.next_questions.flatMap(
    (text) => fillNextQuestion({ language: wording.language, text }, facts, medicineNames) ?? [],
  );

  return {
    ...answer,
    sentence: sentence + describeCautions(facts, wording.language),
    language: wording.language,
    nextQuestions: [...new Set(nextQuestions)].slice(0, MOST_NEXT_QUESTIONS),
  };
}

/**
 * Only what the records can answer, so a tapped question never leads to "I don't have that". "It"
 * is the medicine in this answer, which the next question is told about.
 */
function listNextQuestions({ facts, hasMedicines, hasResults }: AskedAbout) {
  const { blanks, plainAnswer, isOneMedicine } = facts;
  const isNew = (blank: BlankName) => blanks[blank] && !plainAnswer.includes(`{${blank}}`);

  return [
    isOneMedicine && isNew("doctor") && "Which doctor prescribed it?",
    isOneMedicine && isNew("when") && "When does {person} take it?",
    isOneMedicine && isNew("purpose") && "What is it for?",
    hasMedicines && !facts.mustUse.includes("when") && "What does {person} take at night?",
    hasMedicines && "Which medicines does {person} take now?",
    hasResults && !blanks.test && !blanks.tests && "What are {person}'s latest test results?",
  ].filter((question) => typeof question === "string");
}
