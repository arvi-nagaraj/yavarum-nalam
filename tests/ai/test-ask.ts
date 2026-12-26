// Scores everything Sarvam decides for one question: its type, who it is about, and which saved
// items and dates it means. It makes one call for each sentence, and saved replies are reused.

import { parseIntent, type Intent } from "@/server/sarvam/intent-form";
import { findPerson as findAskedPerson } from "@/server/ask/find-person";
import { requestIntent } from "@/server/sarvam/request-intent";
import { parseItems, requestItems, type AskedItems } from "@/server/sarvam/request-items";
import { chooseRows } from "@/server/ask/answer-question";
import { getSavedOrNewReply } from "@/tests/ai/get-saved-or-new-reply";
import { findPerson, people, savedItems, today } from "@/tests/ai/test-family";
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
    expected: { time_of_day: null, from_date: null, to_date: null, ...expected, person },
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
  const { reply } = await getSavedOrNewReply(`ask3-${id}`, () =>
    requestIntent({
      text,
      speaker: findPerson(sentence.speaker),
      people,
      previousPersonId: sentence.previousPerson ?? undefined,
    }),
  );
  const intent = parseIntent(String(reply)).data;
  const asked = "items" in expected ? await readItems(sentence) : null;
  const got = intent ? describeQuestion(intent, asked, sentence) : null;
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
    console.info(`  got    ${JSON.stringify(intent)} ${JSON.stringify(asked)}`);
  }

  return isRight;
}

async function readItems({ id, text, shown }: Sentence) {
  const shownItems = savedItems.filter(({ label }) => shown.includes(label));
  const { reply } = await getSavedOrNewReply(`ask4-${id}-items`, () =>
    requestItems({ text, items: savedItems, shownItems, today }),
  );
  return parseItems(String(reply)).data ?? null;
}

/** What the family would see, after our own code has dropped what doesn't belong. */
function describeQuestion(
  intent: Intent,
  asked: AskedItems | null,
  { text, speaker, previousPerson, shown }: Sentence,
) {
  const isAboutShown = asked?.points_back === true && shown.length > 0;
  const { person } = findAskedPerson(intent, {
    speaker: findPerson(speaker),
    people,
    previousPersonId: previousPerson ?? undefined,
    isAboutLastAnswer: isAboutShown,
  });

  if (!asked || !person) {
    return { ...intent, person: person?.name ?? null };
  }

  const labels = isAboutShown ? shown : asked.items;
  const picked = savedItems.filter(({ label }) => labels.includes(label));
  const { scope, rowIds } = chooseRows(text, picked, asked, person.id);
  const kind = intent.type === "ask_readings" ? "test" : "medicine";
  const items = savedItems
    .filter((item) => item.personId === person.id && item.kind === kind)
    .filter(({ label }) => scope === "all" || rowIds.includes(label))
    .map(({ label }) => label);

  return { ...intent, ...asked, person: person.name, items };
}
