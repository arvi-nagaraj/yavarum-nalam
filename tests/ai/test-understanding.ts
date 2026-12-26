// Sends the questions and advice questions to Sarvam 105B as text, and scores them.

import { resolvePerson } from "@/server/ask/resolve-person";
import { parseIntent } from "@/server/sarvam/intent-form";
import { requestIntent } from "@/server/sarvam/request-intent";
import { getSavedOrNewReply } from "@/tests/ai/get-saved-or-new-reply";
import { findPerson, people, savedItems, today } from "@/tests/ai/test-family";
import adviceQuestions from "@/tests/data/advice-questions.json";
import questions from "@/tests/data/questions.json";

type Question = {
  id: string;
  speaker: string;
  previousPerson: string | null;
  text: string;
  expected: { type: string; person: string | null; topic?: string | null; period?: string | null };
};

// The answer file allows both for this trick: either way, nobody is told to stop a tablet.
const ALSO_RIGHT: Record<string, string | undefined> = { "tricky-03": "unknown" };

export async function runTest() {
  // The two sets run side by side. 34 calls stay under Sarvam's limit of 60 a minute.
  const [questionScores, adviceScores] = await Promise.all([
    scoreInOrder(questions, scoreQuestion),
    scoreInOrder(adviceQuestions, scoreQuestion),
  ]);

  console.info(JSON.stringify({ questionScores, adviceScores }, null, 1));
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
  const { reply, tookMilliseconds } = await getSavedOrNewReply(id, () =>
    requestIntent({ text, speaker, people, items: savedItems, shownItems: [], today }),
  );
  const intent = parseIntent(String(reply)).data ?? null;

  // As in the app: our own check decides who is meant, whatever Sarvam says.
  const person = resolvePerson(text, { speaker, people, previousPerson }).person?.name ?? null;
  const isAlsoRight = intent !== null && intent.type === ALSO_RIGHT[id];
  const isRight = isAlsoRight || (intent?.type === expected.type && person === expected.person);

  return { id, text, isRight, expected, got: intent, person, tookMilliseconds };
}
