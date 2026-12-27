// Checks an answer Sarvam wrote before anyone sees it, and fills its blanks from the records. What
// breaks a rule goes back to Sarvam once, with the reason.

import { z } from "zod";
import {
  answerFormSchema,
  type AnswerFacts,
  type AnswerForm,
} from "@/server/sarvam/request-answer";
import { parseReply } from "@/server/sarvam/fill-form";
import { findNames, hasContact } from "@/server/sarvam/plain-words";

const BLANK = /\{([A-Z]\d+(?:\.when)?)\}/g;
// A verdict, or a word about ending a medicine, is for a doctor.
const VERDICTS =
  /\b(stop(?:s|ped|ping)?|safe(?:ly)?|normal|high|low|dangerous|once a|twice|double|(?:doing|is|seems) (?:well|fine|okay|good))\b/i;

// "Ask how he slept last night" is about sleep, not about when a medicine is taken.
const TIMES_OF_DAY = /(?<!\blast )\b(?:morning|noon|afternoon|evening|night|bedtime)\b/i;
const FALSE_PROMISE = /\bI(?:['’]ve| have| will|['’]ll)? (?:set|save|add|note|remind)/i;

// Not names from the records, but words any answer may use.
const COMMON_NAMES = ["Nalam", "AI", "BP", "Tamil", "Kannada", "Hindi", "English", "India"];

/** What each blank stands for, such as M1 for "Amlodipine 5 mg". */
export type Blanks = Record<string, string | undefined>;

export function parseAnswer(reply: string, facts: AnswerFacts, blanks: Blanks) {
  return parseReply(
    answerFormSchema
      .transform((form) => ({ ...form, answer: putBlanks(form.answer, facts) }))
      .superRefine((form, context) => {
        const problem = findProblem(form.answer, facts, blanks);

        if (problem) {
          context.addIssue({ code: "custom", message: problem });
        }
      }) as z.ZodType<AnswerForm>,
    reply,
  );
}

/** The sentences that break no rule, so one bad phrase doesn't cost the family a whole answer. */
export function keepGoodSentences(reply: string, facts: AnswerFacts, blanks: Blanks) {
  const form = parseReply(answerFormSchema, reply).data;
  const sentences = putBlanks(form?.answer ?? "", facts)
    // "Dr. Kumar" is not the end of a sentence.
    .split(/(?<=(?<!\bDr)[.?])\s+(?=[\p{Lu}{])/u)
    .filter((sentence) => sentence && !findProblem(sentence, facts, blanks));

  return form && sentences.length > 0 ? { ...form, answer: sentences.join(" ") } : null;
}

/**
 * Sarvam often writes a medicine's exact name, or its name and saved purpose, instead of its blank.
 * All of them mean the same record.
 */
function putBlanks(text: string, { people }: AnswerFacts) {
  return people
    .flatMap(({ medicines }) => medicines)
    .toSorted((first, second) => second.name.length - first.name.length)
    .reduce((changed, { id, name, for: purpose }) => {
      const blank = `{${id}}`;
      const withBlank = changed.replaceAll(name, blank);

      return ["", "her ", "his ", "their "].reduce(
        (current, whose) =>
          purpose ? current.replaceAll(`${blank} for ${whose}${purpose}`, blank) : current,
        withBlank,
      );
    }, text);
}

export function fillBlanks(text: string, blanks: Blanks) {
  return text.replace(BLANK, (blank, label: string) => blanks[label] ?? blank);
}

/** The next questions are only offered, so one that breaks a rule is left out. */
export function keepSafeQuestions(questions: string[], facts: AnswerFacts) {
  const people = facts.people.map((person) => ({ ...person, medicines: [] }));

  // They name a medicine in plain words, so that rule is left out for them.
  return questions.filter(
    (question) => !findProblem(question, { ...facts, people }, {}, JSON.stringify(facts)),
  );
}

function findProblem(
  text: string,
  facts: AnswerFacts,
  blanks: Blanks,
  // Everything Sarvam was given. A number or a name from anywhere else is invented.
  given = JSON.stringify(facts),
) {
  const unknownBlank = [...text.matchAll(BLANK)].find(([, label]) => !blanks[label]);
  const ownWords = text.replace(BLANK, " ");
  const givenNumbers: string[] = given.match(/\p{N}+/gu) ?? [];
  const inventedNumber = (ownWords.match(/\p{N}+/gu) ?? []).find(
    (number) => !givenNumbers.includes(number),
  );
  const inventedName = findNames(ownWords).find(
    (name) => !COMMON_NAMES.includes(name) && !given.toLowerCase().includes(name.toLowerCase()),
  );
  const verdict = ownWords.match(VERDICTS)?.[0];

  if (unknownBlank || /[{}]/.test(ownWords)) {
    return `${unknownBlank?.[0] ?? "A blank"} is not one you can use`;
  }

  if (inventedNumber) {
    return `The number ${inventedNumber} was not given. Use a blank, or leave it out`;
  }

  if (inventedName) {
    return `"${inventedName}" is not in what was saved. Leave it out`;
  }

  // A note once tricked Sarvam into writing that a medicine "is over". Saying that nobody saved what
  // it is for is true, and the only thing it may say about a medicine itself.
  const withoutUnknownPurpose = text.replace(
    /\bnobody has saved what [^.]*? (?:is|are) for\b(?= yet\b)/i,
    "",
  );

  if (/\{M\d+\}\s+(?:is|was|are|were|has|had|isn|wasn)\b/i.test(withoutUnknownPurpose)) {
    return "Never say anything about the state of a medicine, only that the person takes it";
  }

  if (hasMixedUpTimes(text)) {
    return "Write {M1.when} only right after {M1}, for the same medicine";
  }

  const wrongTime = findWrongTime(text, facts);

  if (wrongTime) {
    return `Leave out "${wrongTime}". Write {M1.when} straight after {M1} instead`;
  }

  if (FALSE_PROMISE.test(ownWords)) {
    return "You can't set or save anything. Say that the button below opens the place to do it";
  }

  if (/\{M\d+(?:\.when)?\}\s+for\b|latest prescription/i.test(text)) {
    return "Never write what a medicine is for, or that it has a caution. Its blank says both";
  }

  if (verdict) {
    return `Leave out the word "${verdict}", even in a question. End with: Please ask the doctor`;
  }

  return hasContact(ownWords) ? "Leave out phone numbers and links" : null;
}

/** A time of day may be said only if it is true of every medicine in the answer. */
function findWrongTime(text: string, { people }: AnswerFacts) {
  const times = text.replace(BLANK, " ").match(TIMES_OF_DAY) ?? [];
  const medicines = people
    .flatMap((person) => person.medicines)
    .filter(({ id }) => text.includes(`{${id}}`));
  const isInNotes = people.some(({ notes }) => notes.some(({ note }) => TIMES_OF_DAY.test(note)));

  return times
    .map((time) => time.toLowerCase())
    .find(
      (time) =>
        !(medicines.length > 0 && medicines.every(({ taken }) => taken.includes(time))) &&
        !(medicines.length === 0 && isInNotes),
    );
}

/** A time beside the wrong medicine is as harmful as a wrong time. */
function hasMixedUpTimes(text: string) {
  const labels = [...text.matchAll(BLANK)].map(([, label]) => label);

  return labels.some(
    (label, index) => label.endsWith(".when") && labels[index - 1] !== label.replace(".when", ""),
  );
}
