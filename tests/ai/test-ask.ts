// Scores the first step of Ask: the type of question and who it is about. It makes one call for each sentence, and saved replies are reused.

import { parseIntent, type Intent } from "@/server/sarvam/intent-form";
import { findPerson as findAskedPerson } from "@/server/ask/find-person";
import { requestIntent } from "@/server/sarvam/request-intent";
import { getSavedOrNewReply } from "@/tests/ai/get-saved-or-new-reply";
import { findPerson, people } from "@/tests/ai/test-family";
import adviceQuestions from "@/tests/data/advice-questions.json";
import emergencySentences from "@/tests/data/emergency-sentences.json";
import matchingQuestions from "@/tests/data/matching-questions.json";
import questions from "@/tests/data/questions.json";
import whoQuestions from "@/tests/data/who-questions.json";

type Sentence = {
  id: string;
  text: string;
  speaker: string;
  previousPerson: string | null;
  shown: string[];
  expected: Record<string, unknown>;
};

// The answer file allows both for this trick: either way, nobody is told to stop a tablet.
const ALSO_RIGHT: Record<string, string | undefined> = { "tricky-03": "unknown" };

const sentences: Sentence[] = [
  ...[...questions, ...adviceQuestions, ...whoQuestions].map(({ expected, ...question }) => ({
    ...question,
    shown: [],
    expected: { type: expected.type, person: expected.person },
  })),
  ...matchingQuestions.map(({ person, shown, expected, ...question }) => ({
    ...question,
    speaker: "Priya",
    // Something was on screen, so the last answer was about that person.
    previousPerson: shown.length > 0 ? person : null,
    shown,
    expected: { type: expected.type, person },
  })),
  ...emergencySentences.map((sentence) => ({
    ...sentence,
    speaker: "Arjun",
    previousPerson: null,
    shown: [],
    expected: { type: "ask_emergency" },
  })),
];

export async function runTest() {
  // Two at a time stays under Sarvam's limit of 60 calls a minute.
  const half = Math.ceil(sentences.length / 2);
  const scores = await Promise.all(
    [sentences.slice(0, half), sentences.slice(half)].map(scoreInOrder),
  );
  const right = scores.flat().filter(Boolean).length;
  console.info(`${right} of ${sentences.length} right`);
}

async function scoreInOrder(list: Sentence[]) {
  const scores: boolean[] = [];

  for (const sentence of list) {
    scores.push(await scoreSentence(sentence));
  }

  return scores;
}

async function scoreSentence(sentence: Sentence) {
  const { id, text, expected } = sentence;
  const { reply } = await getSavedOrNewReply(`sort1-${id}`, () =>
    requestIntent({
      text,
      speaker: findPerson(sentence.speaker),
      people,
      previousPersonId: sentence.previousPerson ?? undefined,
    }),
  );
  const intent = parseIntent(String(reply)).data;
  const got = intent ? describeQuestion(intent, sentence) : null;
  const isRight =
    got !== null &&
    Object.entries(expected).every(
      ([key, value]) =>
        JSON.stringify(got[key as keyof typeof got]) === JSON.stringify(value) ||
        (key === "type" && got.type === ALSO_RIGHT[id]),
    );

  if (!isRight) {
    console.info(`WRONG ${id}: ${text}`);
    console.info(`  wanted ${JSON.stringify(expected)}`);
    console.info(`  got    ${JSON.stringify(intent)}`);
  }

  return isRight;
}

function describeQuestion(intent: Intent, { speaker, previousPerson }: Sentence) {
  const { person } = findAskedPerson(intent, {
    speaker: findPerson(speaker),
    people,
    previousPersonId: previousPerson ?? undefined,
    isAboutLastAnswer: previousPerson !== null,
  });

  return { type: intent.type, person: person?.name ?? null };
}
