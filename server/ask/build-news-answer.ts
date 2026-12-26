// Answers "How has Paati been?" from what the family noted after calls.

import { getCalls } from "@/server/calls/get-calls";
import { describeNote } from "@/server/calls/describe-note";
import { parseNews, requestNews } from "@/server/sarvam/request-news";
import { requestSpokenTranslation } from "@/server/sarvam/request-spoken-translation";
import { formatDate, getToday } from "@/shared/format-date";
import { fill } from "@/shared/phrases/fill";
import type { About } from "@/server/ask/build-answer";
import type { FamilyMember } from "@/server/family/get-family";
import type { Phrases } from "@/shared/phrases/phrases";
import type { AskAnswer } from "@/shared/schemas/ask";

const MOST_NOTES = 5;

export async function buildNewsAnswer(
  question: string,
  about: About,
  members: FamilyMember[],
  phrases: Phrases,
): Promise<AskAnswer> {
  const { answers, language } = phrases;
  const today = getToday();
  const calls = (await getCalls(about.id)).filter(({ note }) => note).slice(0, MOST_NOTES);

  if (calls.length === 0) {
    return {
      kind: "message",
      title: answers.nothingTitle,
      text: fill(answers.noNotesText, { person: about.name }),
      phoneNumbers: [],
    };
  }

  const facts = {
    question,
    person: about.name,
    notes: calls.map((call) => ({
      written_by: members.find(({ id }) => id === call.caller_id)?.name ?? null,
      date: formatDate(call.called_on, today),
      note: call.note ?? "",
    })),
  };
  const sentence = await requestNews(facts)
    .then((reply) => parseNews(reply).data)
    .then((news) => news && requestSpokenTranslation(news.answer, language))
    .catch(() => null);

  return {
    kind: "notes",
    // The notes below already answer the question, so a failure only needs a heading for them.
    sentence: sentence || fill(answers.notesTitle, { person: about.name }),
    language,
    nextQuestions: [],
    personId: about.id,
    notes: calls.map((call) => describeNote(call, members, today, phrases)),
  };
}
