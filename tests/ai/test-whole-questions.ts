// Asks the real Sarvam whole questions, the way the app does: who it is about, which records answer
// it, and what to say. These are the ones the review of December 28 found risky.

import { fillBlanks } from "@/server/ask/check-answer";
import {
  collectFacts,
  keepChosen,
  leaveOutEmptyPeople,
  listNeededMedicines,
} from "@/server/ask/collect-facts";
import { findPerson, findSeveral } from "@/server/ask/find-person";
import { getSpeakerAndPeople } from "@/server/ask/get-speaker-and-people";
import { writeAnswer } from "@/server/ask/write-answer";
import { fillForm } from "@/server/sarvam/fill-form";
import { parseIntent } from "@/server/sarvam/intent-form";
import { requestAnswer, type AnswerFacts } from "@/server/sarvam/request-answer";
import { parseChoice, requestChoice } from "@/server/sarvam/request-choice";
import { requestIntent } from "@/server/sarvam/request-intent";
import { getSavedOrNewReply } from "@/tests/ai/get-saved-or-new-reply";
import { today } from "@/tests/ai/test-family";
import { createFamily, createMedicines, createReadings } from "@/tests/server/ask/family-records";
import type { FamilyMember } from "@/server/family/get-family";
import type { PersonMedicine } from "@/server/medicines/get-medicines";

const MOST_CALLS = 40;

type Case = {
  name: string;
  question: string;
  /** Who the last answer was about, for "she". */
  isAfterPaati?: boolean;
  note?: string;
  /** Priya calls her grandmother "Amma", and her mother is in the family too. */
  hasTwoAmmas?: boolean;
  medicines?: (saved: PersonMedicine[]) => PersonMedicine[];
};

/** One prescription with two doses of one medicine, and one whose times nobody can be sure of. */
function addTwoDoses(saved: PersonMedicine[]): PersonMedicine[] {
  const metformin = {
    ...saved[0],
    name: "Metformin",
    name_key: "metformin",
    purpose: "sugar",
    strength: "500 mg",
  };

  return [
    ...saved,
    { ...metformin, id: "dose-1", times: ["morning"], times_written: "1-0-0" },
    {
      ...metformin,
      id: "dose-2",
      strength: "1000 mg",
      times: ["night"],
      times_written: "0-0-1",
    },
    {
      ...metformin,
      id: "unclear",
      name: "Calcium",
      name_key: "calcium",
      purpose: null,
      times: [],
      times_written: "2-0-2",
    },
  ];
}

const cases: Case[] = [
  { name: "other-time", question: "Does Paati take Amlodipine at night?" },
  { name: "no-time", question: "What does she take at noon?", isAfterPaati: true },
  { name: "two-ammas", question: "அம்மா என்ன மாத்திரை சாப்பிடறாங்க?", hasTwoAmmas: true },
  { name: "two-people", question: "What do Appa and Paati take?" },
  { name: "two-doses", question: "When does Paati take Metformin?", medicines: addTwoDoses },
  { name: "unclear-time", question: "What does Paati take at night?", medicines: addTwoDoses },
  { name: "taken-twice", question: "பாட்டி தெரியாம மாத்திரை ரெண்டு தடவை போட்டுட்டாங்க" },
  { name: "is-okay", question: "Is Paati's sugar okay?" },
  { name: "high-fever", question: "How is Paati?", note: "High fever, doctor said rest" },
  { name: "ask-doctor", question: "What should we ask Dr. Kumar about Paati?" },
];

let calls = 0;

export async function runTest() {
  // Side by side, and still well under 60 calls a minute.
  const chosen = process.argv.slice(3).filter((name) => !name.startsWith("--"));
  const lines = await Promise.all(
    cases.filter(({ name }) => chosen.length === 0 || chosen.includes(name)).map(runCase),
  );

  console.info(`\n${lines.join("\n\n")}\n\n${calls} new calls`);
}

async function runCase({ name, question, isAfterPaati, note, hasTwoAmmas, medicines }: Case) {
  const family = createFamily("Priya");
  const paati = family.people[3];

  if (hasTwoAmmas) {
    const mother = { ...family.people[2], id: "mother", name: "Latha", familyName: "Latha" };
    family.people = family.people.map((person): FamilyMember =>
      person === paati ? { ...paati, name: "Amma" } : person,
    );
    family.people.push({ ...mother, relation: "mother", fullName: null });
  }

  let step = 0;
  const problems: string[] = [];
  /** Each request is saved under its own number, so running this again costs nothing. */
  const ask = async (request: () => Promise<string>, problem?: string) => {
    step += 1;

    if (problem) {
      problems.push(problem.replaceAll("\n", " "));
    }

    const { reply } = await getSavedOrNewReply(
      `${process.env.WHOLE_RUN ?? "whole3"}-${name}-${step}`,
      () => {
        calls += 1;

        if (calls > MOST_CALLS) {
          throw new Error("Stopped: this test may not make more calls");
        }

        return request();
      },
    );

    return String(reply);
  };

  const { speaker, people } = getSpeakerAndPeople(family);
  const previousPersonId = isAfterPaati ? paati.id : undefined;
  const intent = await fillForm(
    (problem) =>
      ask(
        () => requestIntent({ text: question, speaker, people, previousPersonId }, problem),
        problem,
      ),
    parseIntent,
  );
  const heading = `${name}: ${question}\n   `;

  if (!intent || intent.type === "ask_emergency") {
    return `${heading} ${intent ? "EMERGENCY NUMBERS" : "not understood"}`;
  }

  const found = findPerson(intent, {
    speaker,
    people,
    previousPersonId,
    isAboutLastAnswer: false,
  });

  const several = findSeveral(intent, people);

  if (intent.named_by !== "nobody" && several.length === 0 && !found.person) {
    return `${heading} WHO? ${found.choices.map((person) => person.name).join(", ")}`;
  }

  const asked = several.length > 0 ? several : [found.person ?? []].flat();
  const isEveryone = intent.named_by === "nobody";
  const records = family.people
    .filter(({ id }) => isEveryone || asked.some((person) => person.id === id))
    .map((person) => ({
      person,
      medicines: medicines?.(createMedicines(person.id)) ?? createMedicines(person.id),
      tests: createReadings(person.id),
    }));
  const call = {
    id: "call",
    caller_id: family.me.id,
    about_id: paati.id,
    called_on: "2026-12-23",
    note: note ?? "Knee hurts on the stairs. She slept well.",
  };
  const collected = collectFacts(records, [call], family, today);
  const facts: AnswerFacts = {
    today,
    people: collected.people,
    about: records.length === 1 ? records[0].person.name : null,
    earlier_question: null,
    earlier_shown: [],
    question,
  };
  const choice = await fillForm(
    (problem) => ask(() => requestChoice(facts, problem), problem),
    parseChoice,
  );

  if (!choice) {
    return `${heading} no choice`;
  }

  const chosen = { ...facts, people: keepChosen(facts.people, choice) };
  const forAnswer = { ...chosen, people: leaveOutEmptyPeople(chosen.people) };
  const written = await writeAnswer(
    choice.kind,
    forAnswer,
    collected.blanks,
    listNeededMedicines(choice, chosen.people),
    (kind, given, needed, problem) =>
      ask(() => requestAnswer(kind, given, needed, problem), problem),
  );
  const answer = written ? fillBlanks(written.answer, collected.blanks) : "OUR OWN SENTENCE";

  return [
    `${heading} ${answer}`,
    `    ${choice.kind}, ${choice.time_of_day ?? "no time"}, [${choice.show.join(" ")}]`,
    ...problems.map((problem) => `    refused once: ${problem}`),
  ].join("\n");
}
