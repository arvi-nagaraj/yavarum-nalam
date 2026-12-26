// Checks that Sarvam picks the right saved medicines, tests and dates, and writes usable questions
// for Home. It makes one call for each question in the file, and one more for Home.

import { isUsable } from "@/server/home/ready-questions";
import { parseIntent } from "@/server/sarvam/intent-form";
import { requestIntent } from "@/server/sarvam/request-intent";
import {
  parseReadyQuestions,
  requestReadyQuestions,
} from "@/server/sarvam/request-ready-questions";
import { getSavedOrNewReply } from "@/tests/ai/get-saved-or-new-reply";
import { findPerson, people, savedItems, today } from "@/tests/ai/test-family";
import questions from "@/tests/data/matching-questions.json";

type MatchingQuestion = {
  id: string;
  text: string;
  shown: string[];
  person: string;
  expected: object;
};

export async function runTest() {
  for (const { id, text, shown, person, expected } of questions as MatchingQuestion[]) {
    const shownItems = savedItems.filter(({ label }) => shown.includes(label));
    const question = { text, speaker: findPerson("Priya"), people, items: savedItems, shownItems };
    const { reply, tookMilliseconds } = await getSavedOrNewReply(id, () =>
      requestIntent({ ...question, today }),
    );
    const intent = parseIntent(String(reply)).data;
    const wanted = { time_of_day: null, from_date: null, to_date: null, ...expected };
    // What the family would see: "all" shows everything, and another person's items are dropped.
    const kind = intent?.type === "ask_readings" ? "test" : "medicine";
    const isAboutShown = intent?.points_back === true && shownItems.length > 0;
    const pickedLabels = isAboutShown ? shown : intent?.scope === "missing" ? [] : intent?.items;
    const items = savedItems
      .filter((item) => item.personId === person && item.kind === kind)
      .filter(
        ({ label }) => (!isAboutShown && intent?.scope === "all") || pickedLabels?.includes(label),
      )
      .map(({ label }) => label);
    const got = Object.fromEntries(
      Object.keys(wanted).map((key) => [
        key,
        key === "items" ? items : intent?.[key as keyof typeof intent],
      ]),
    );
    const isRight = JSON.stringify(got) === JSON.stringify(wanted);

    console.info(`${isRight ? "right" : "WRONG"} ${id} ${tookMilliseconds} ms: ${text}`);

    if (!isRight) {
      console.info(`  wanted ${JSON.stringify(wanted)}\n  got    ${JSON.stringify(intent)}`);
    }
  }

  await writeHomeQuestions();
}

async function writeHomeQuestions() {
  const request = ["Paati", "Appa"].map((name, index) => {
    const own = savedItems.filter(({ personId }) => personId === name);
    return {
      id: `P${index + 1}`,
      medicines: own
        .filter(({ kind }) => kind === "medicine")
        .map((item) => ({ id: item.label, name: item.name, purpose: item.purpose })),
      tests: own
        .filter(({ kind }) => kind === "test")
        .map((item) => ({ id: item.label, name: item.name })),
    };
  });
  const { reply } = await getSavedOrNewReply("home-questions", () =>
    requestReadyQuestions(request),
  );

  for (const question of parseReadyQuestions(String(reply)).data?.questions ?? []) {
    const item = savedItems.find(({ label }) => label === question.item);
    console.info(`${item && isUsable(question, item) ? "usable" : "DROPPED"}: ${question.text}`);
  }
}
