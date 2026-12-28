// Answers one question. Sarvam does the thinking, in three short steps: who it is about and whether
// it is urgent, which records answer it, and what to say. Our code looks things up and checks.

import { trackAiRun } from "@/server/ai-runs/track-ai-run";
import { buildFallback } from "@/server/ask/build-fallback";
import { keepSafeQuestions } from "@/server/ask/check-answer";
import { chooseButtons } from "@/server/ask/choose-buttons";
import {
  collectFacts,
  keepChosen,
  leaveOutEmptyPeople,
  listNeededMedicines,
} from "@/server/ask/collect-facts";
import { findPerson, findSeveral } from "@/server/ask/find-person";
import { getRecords, type PersonRecords } from "@/server/ask/get-saved-items";
import { getSpeakerAndPeople } from "@/server/ask/get-speaker-and-people";
import { showRows } from "@/server/ask/show-rows";
import { translateAnswer, writeAnswer } from "@/server/ask/write-answer";
import { getCalls, type Call } from "@/server/calls/get-calls";
import { requireFamily } from "@/server/family/get-family";
import { getRequestPhrases } from "@/server/language/request-language";
import { fillForm } from "@/server/sarvam/fill-form";
import { parseIntent } from "@/server/sarvam/intent-form";
import { parseChoice, requestChoice, type Choice } from "@/server/sarvam/request-choice";
import { INTENT_MODEL, requestIntent } from "@/server/sarvam/request-intent";
import { limitTime } from "@/server/sarvam/time-limit";
import { buildEmergencyAnswer } from "@/shared/emergency-answer";
import { getToday } from "@/shared/format-date";
import { fill } from "@/shared/phrases/fill";
import { joinNames } from "@/shared/phrases/join-names";
import { nameApart } from "@/shared/phrases/name-apart";
import type { Family, FamilyMember } from "@/server/family/get-family";
import type { Intent } from "@/server/sarvam/intent-form";
import type { AnswerFacts } from "@/server/sarvam/request-answer";
import type { Phrases } from "@/shared/phrases/phrases";
import type { AskAnswer, PreviousAnswer } from "@/shared/schemas/ask";

const MOST_NEXT_QUESTIONS = 2;
// The browser stops waiting after 40 seconds, and the saved records must reach it before that.
const LONGEST_ANSWER_MILLISECONDS = 30_000;
// Until this step is done nobody knows if it is urgent. When it fails, the screen shows 112.
const LONGEST_SORTING_MILLISECONDS = 10_000;

export async function answerQuestion(text: string, previous?: PreviousAnswer): Promise<AskAnswer> {
  const [phrases, family] = await Promise.all([getRequestPhrases(), requireFamily()]);
  // Read while Sarvam works out who the question is about, so nobody waits for it afterwards.
  const reading = Promise.all([getRecords(family.people), getCalls()]);
  // An urgent question never looks at these, so a problem here must not stop its answer.
  reading.catch(() => {});

  // One question counts once in the daily limits, however many steps it takes.
  return trackAiRun({ pipeline: "ask", model: INTENT_MODEL }, () =>
    limitTime(LONGEST_ANSWER_MILLISECONDS, async () => {
      const { speaker, people } = getSpeakerAndPeople(family);
      const intent = await limitTime(LONGEST_SORTING_MILLISECONDS, () =>
        fillForm(
          (problem) =>
            requestIntent(
              { text, speaker, people, previousPersonId: previous?.personId ?? undefined },
              problem,
            ),
          parseIntent,
        ),
      );

      if (intent?.type === "ask_emergency") {
        return buildEmergencyAnswer(phrases, findOnlyState(family));
      }

      const about = intent && findAbout(intent, family, phrases, previous);

      return about?.isUnclear
        ? buildWhoAnswer(about.names, phrases)
        : answerFromRecords(text, about?.personIds ?? null, family, phrases, reading, previous);
    }),
  );
}

async function answerFromRecords(
  question: string,
  personIds: string[] | null,
  family: Family,
  phrases: Phrases,
  reading: Promise<[PersonRecords<FamilyMember>[], Call[]]>,
  previous?: PreviousAnswer,
): Promise<AskAnswer> {
  const people = family.people.filter(({ id }) => personIds?.includes(id) ?? true);
  const [allRecords, calls] = await reading;
  const records = allRecords.filter(({ person }) => personIds?.includes(person.id) ?? true);
  const collected = collectFacts(records, calls, family, getToday());
  const { rows, blanks } = collected;
  const about = people.length === 1 ? people[0] : null;
  const facts: AnswerFacts = {
    today: getToday(),
    people: collected.people,
    about: about?.name ?? null,
    earlier_question: previous?.question ?? null,
    earlier_shown: [...rows].flatMap(([label, { row }]) =>
      previous?.rowIds.includes(row.id) ? label : [],
    ),
    question,
  };
  const choice: Choice = (await fillForm(
    (problem) => requestChoice(facts, problem),
    parseChoice,
  ).catch(() => null)) ?? {
    wants: "",
    kind: "medicines",
    time_of_day: null,
    asked_by_name: null,
    show: [...rows.keys()],
  };
  const chosen = { ...facts, people: keepChosen(facts.people, choice) };
  const needed = listNeededMedicines(choice, chosen.people);
  const written = await writeAnswer(
    choice.kind,
    { ...chosen, people: leaveOutEmptyPeople(chosen.people) },
    blanks,
    needed,
  );
  const shown = showRows(chosen.people, collected, records, family, phrases);
  const nextQuestions = written ? keepSafeQuestions(written.next_questions, chosen) : [];
  const [sentence, ...translatedQuestions] = await translateAnswer(
    written ? [written.answer, ...nextQuestions.slice(0, MOST_NEXT_QUESTIONS)] : [],
    chosen,
    blanks,
    phrases.language,
  );

  return {
    kind: "answer",
    sentence: sentence ?? buildFallback(choice.kind, about?.name ?? null, shown, phrases),
    language: phrases.language,
    // Sarvam's own knowledge, not the family's records, so the screen says so.
    isGeneral: choice.kind === "meaning_of_a_word" && sentence !== null && sentence !== undefined,
    nextQuestions: translatedQuestions.flatMap((nextQuestion) => nextQuestion ?? []),
    personId: about?.id ?? null,
    people: shown,
    // A question that wasn't understood may have been a call for help.
    buttons:
      written || shown.length > 0
        ? await chooseButtons(choice.kind, about, chosen)
        : [{ kind: "emergency_numbers" }],
  };
}

/** Nobody is chosen silently: when two people fit, or none does, the asker is asked. */
function findAbout(intent: Intent, family: Family, phrases: Phrases, previous?: PreviousAnswer) {
  const { speaker, people } = getSpeakerAndPeople(family);

  if (intent.named_by === "nobody") {
    return { isUnclear: false as const, personIds: null };
  }

  const several = findSeveral(intent, people);

  if (several.length > 0) {
    return { isUnclear: false as const, personIds: several.map(({ id }) => id) };
  }

  const { person, choices } = findPerson(intent, {
    speaker,
    people,
    previousPersonId: previous?.personId ?? undefined,
    isAboutLastAnswer: false,
  });

  if (person) {
    return { isUnclear: false as const, personIds: [person.id] };
  }

  const members = choices.flatMap(
    ({ id }) => family.people.find((member) => member.id === id) ?? [],
  );

  return { isUnclear: true as const, names: nameApart(members, phrases) };
}

function buildWhoAnswer(names: string[], { answers, language }: Phrases): AskAnswer {
  return {
    kind: "message",
    title: answers.whoTitle,
    text: fill(answers.whoText, { names: joinNames(names, language) }),
    phoneNumbers: [],
  };
}

/** The state for local numbers, but only when the whole family's known states agree. */
function findOnlyState({ people }: Family) {
  const states = new Set(people.flatMap(({ state }) => state ?? []));
  return states.size === 1 ? [...states][0] : undefined;
}
