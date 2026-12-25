// Step 3: sends the questions, advice questions and recaps to Sarvam 105B as text, and scores them.

import { findPeople } from "@/server/ask/find-person";
import { intentSchema } from "@/server/sarvam/intent-form";
import { recapSchema, requestRecap } from "@/server/sarvam/request-recap";
import { requestIntent } from "@/server/sarvam/request-intent";
import { getReply } from "@/tests/ai/saved-reply";
import adviceQuestions from "@/tests/data/advice-questions.json";
import family from "@/tests/data/family.json";
import questions from "@/tests/data/questions.json";
import recaps from "@/tests/data/recaps.json";
import type { Person } from "@/server/db/sample-records";
import type { z } from "zod";

type Question = {
  id: string;
  speaker: string;
  previousPerson: string | null;
  text: string;
  expected: { type: string; person: string | null; topic?: string | null; period?: string | null };
};
type RecapItems = z.infer<typeof recapSchema>;

const people: Person[] = family.people;
const { today } = family;
// The answer file allows both for this trick: either way, nobody is told to stop a tablet.
const ALSO_RIGHT: Record<string, string | undefined> = { "tricky-03": "unknown" };

export async function runTest() {
  // The three sets run side by side. 44 calls stay under Sarvam's limit of 60 a minute.
  const [questionScores, adviceScores, recapScores] = await Promise.all([
    scoreInOrder(questions, scoreQuestion),
    scoreInOrder(adviceQuestions, scoreQuestion),
    scoreInOrder(recaps, scoreRecap),
  ]);

  console.info(JSON.stringify({ questionScores, adviceScores, recapScores }, null, 1));
}

async function scoreInOrder<Item, Score>(items: Item[], score: (item: Item) => Promise<Score>) {
  const scores: Score[] = [];

  for (const item of items) {
    scores.push(await score(item));
  }

  return scores;
}

async function scoreQuestion({
  id,
  text,
  speaker: speakerName,
  previousPerson,
  expected,
}: Question) {
  const speaker = findPerson(speakerName);
  const { reply, tookMilliseconds } = await getReply(id, () =>
    requestIntent({ text, speaker, people, today }),
  );
  const intent = parseReply(intentSchema, reply);

  // As in the app: our code turns the word into a person, and "she" means the previous person.
  const matches = findPeople(intent?.person ?? null, speaker, people);
  const spokenPerson = matches.length === 1 ? matches[0].name : null;
  const person = intent?.person ? spokenPerson : previousPerson;
  const isAlsoRight = intent !== null && intent.type === ALSO_RIGHT[id];
  const isRight = isAlsoRight || (intent?.type === expected.type && person === expected.person);

  return { id, text, isRight, expected, got: intent, person, tookMilliseconds };
}

async function scoreRecap(recap: (typeof recaps)[number]) {
  const { id, text, expected } = recap;
  const { reply, tookMilliseconds } = await getReply(id, () =>
    requestRecap({
      text,
      about: findPerson(recap.about),
      speaker: findPerson(recap.speaker),
      people,
      today,
    }),
  );
  const got = parseReply(recapSchema, reply);
  const problems = matchItems(expected.problems, got?.problems ?? [], isSameProblem);
  const readings = matchItems(expected.readings, got?.readings ?? [], isSameReading);
  const items = [...(got?.problems ?? []), ...(got?.readings ?? [])];

  return {
    id,
    text,
    isValid: got !== null,
    found: problems.found + readings.found,
    missed: [...problems.missed, ...readings.missed],
    invented: [...problems.invented, ...readings.invented],
    wordsNotInText: items.map((item) => item.exactWords).filter((words) => !text.includes(words)),
    got,
    tookMilliseconds,
  };
}

function matchItems<Correct, Got>(
  correctItems: Correct[],
  gotItems: Got[],
  isSame: (correct: Correct, got: Got) => boolean,
) {
  const invented = [...gotItems];
  const missed = correctItems.filter((correct) => {
    const position = invented.findIndex((got) => isSame(correct, got));

    if (position >= 0) {
      invented.splice(position, 1);
    }

    return position < 0;
  });

  return { found: correctItems.length - missed.length, missed, invented };
}

/** A problem can be named in many ways, so the words it came from decide. */
function isSameProblem(correct: { exactWords: string }, got: RecapItems["problems"][number]) {
  return got.exactWords.includes(correct.exactWords) || correct.exactWords.includes(got.exactWords);
}

function isSameReading(
  correct: { kind: string; value: number; value2: number | null; unit: string },
  got: RecapItems["readings"][number],
) {
  return (
    correct.kind === got.kind &&
    correct.value === got.value &&
    correct.value2 === got.value2 &&
    correct.unit.toLowerCase() === got.unit.toLowerCase()
  );
}

function parseReply<Form>(schema: z.ZodType<Form>, reply: unknown) {
  try {
    return schema.safeParse(JSON.parse(String(reply))).data ?? null;
  } catch {
    return null;
  }
}

function findPerson(name: string) {
  const person = people.find((candidate) => candidate.name === name);

  if (!person) {
    throw new Error(`Nobody in the test family is called ${name}`);
  }

  return person;
}
