// The Sunday letter. Sarvam writes it once for each person from the week's call notes, the first
// time they open Home, and it is kept until the next one.

import { createHash } from "node:crypto";
import { cache } from "react";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { trackAiRun } from "@/server/ai-runs/track-ai-run";
import { readCallRows, type Call } from "@/server/calls/get-calls";
import { callFunction } from "@/server/db/call-function";
import { requireFamily, type Family } from "@/server/family/get-family";
import { getRequestLanguage } from "@/server/language/request-language";
import { findLetterDate, isInLetterWeek } from "@/server/letters/letter-week";
import { getMedicines } from "@/server/medicines/get-medicines";
import { fillForm } from "@/server/sarvam/fill-form";
import {
  LETTER_MODEL,
  parseLetter,
  requestLetter,
  type LetterFacts,
  type WrittenLetter,
} from "@/server/sarvam/request-letter";
import { requestSpokenTranslation } from "@/server/sarvam/request-spoken-translation";
import { getToday } from "@/shared/format-date";
import type { Language } from "@/shared/languages";

/** Raise it when the instructions change, so every letter is written again. */
const RULES_VERSION = 3;
const FEWEST_NOTES = 2;
/** A big family's week still makes one short letter, about those heard from last. */
const MOST_PEOPLE = 6;

const WEEKDAY = new Intl.DateTimeFormat("en-IN", { weekday: "long", timeZone: "UTC" });

/** The saved one. A page can start this before it knows the family. */
export const readSavedLetter = cache(async () => {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("sunday_letters").select("made_from,body,about_id");

  if (error) {
    console.warn(`database sunday_letters failed: ${error.code}`);
    return "unreadable" as const;
  }

  return data.at(0) ?? null;
});

/** Null when there is nothing to show: a quiet week, or words that broke our rules twice. */
export async function findLetter(family: Family, language: Language) {
  const [saved, { calls }] = await Promise.all([readSavedLetter(), readCallRows()]);
  const week = collectWeek(family, calls);

  // Home still works without it, so a problem here must not stop the page.
  if (!week || saved === "unreadable") {
    return null;
  }

  if (saved?.made_from !== hashWeek(week, language)) {
    return { date: week.date, written: null };
  }

  const person = family.people.find(({ id }) => id === saved.about_id);
  return saved.body && person
    ? { date: week.date, written: { body: String(saved.body), person } }
    : null;
}

/** Writes it only when there is none for this week, so a second tab costs nothing. */
export async function writeLetter() {
  const [family, language] = await Promise.all([requireFamily(), getRequestLanguage()]);
  const [{ calls }, medicines, letter] = await Promise.all([
    readCallRows(),
    getMedicines(),
    findLetter(family, language),
  ]);
  const week = collectWeek(family, calls);

  if (!week || !letter || letter.written) {
    return { isWritten: Boolean(letter?.written) };
  }

  const medicineNames = medicines.map(({ name }) => name);
  const written = await trackAiRun({ pipeline: "home", model: LETTER_MODEL }, async () => {
    const form = await fillForm(
      (problem) => requestLetter(week.facts, problem),
      (reply) => parseLetter(reply, week.facts, medicineNames),
    );
    return form && translateLetter(form, language);
  });

  await callFunction(await createServerSupabase(), "save_sunday_letter", {
    made_from: hashWeek(week, language),
    body: written?.body ?? null,
    about_id: written ? week.idsByLabel[written.callNext] : null,
  });

  return { isWritten: written !== null };
}

/** One paragraph at a time, so none can be lost or joined to the next. */
async function translateLetter(form: WrittenLetter, language: Language) {
  const paragraphs = [...form.paragraphs.map(({ text }) => text), form.whatToAsk];
  const translated = await Promise.all(
    paragraphs.map((paragraph) => requestSpokenTranslation(paragraph, language)),
  );
  const hasLostNumber = paragraphs.some((paragraph, index) =>
    (paragraph.match(/\p{N}+/gu) ?? []).some((number) => !translated[index].includes(number)),
  );

  return hasLostNumber ? null : { callNext: form.callNext, body: translated.join("\n\n") };
}

type LetterWeek = { date: string; facts: LetterFacts; idsByLabel: Record<string, string> };

/** Null when the family wrote too little for a letter. */
function collectWeek({ me, people, isSample }: Family, calls: Call[]): LetterWeek | null {
  const date = findLetterDate(getToday(), isSample);
  const notes = calls
    // What someone wrote about the reader is no news to them.
    .filter(({ about_id: aboutId }) => aboutId !== me.id)
    .filter(({ about_id: aboutId }) => people.some(({ id }) => id === aboutId))
    .filter((call) => call.note && isInLetterWeek(call.called_on, date))
    // The same order every time, or two notes from one day could look like a change.
    .toSorted((first, second) =>
      `${first.called_on} ${first.id}`.localeCompare(`${second.called_on} ${second.id}`),
    );

  if (notes.length < FEWEST_NOTES) {
    return null;
  }

  const inNotes = people
    .flatMap((person) => {
      const newest = notes.findLast(({ about_id: aboutId }) => aboutId === person.id);
      return newest ? [{ ...person, heardOn: newest.called_on }] : [];
    })
    .toSorted((first, second) => second.heardOn.localeCompare(first.heardOn))
    .slice(0, MOST_PEOPLE)
    .map((person, index) => ({ ...person, label: `P${index + 1}` }));
  const findName = (personId: string) =>
    people.find(({ id }) => id === personId)?.name ?? "a relative";

  return {
    date,
    facts: {
      people: inNotes.map(({ id, label, name, relation }) => ({
        id: label,
        name,
        relation,
        news: notes
          .filter(({ about_id: aboutId }) => aboutId === id)
          .map((call) => ({
            day: WEEKDAY.format(new Date(call.called_on)),
            told_to: call.caller_id === me.id ? "you" : findName(call.caller_id),
            note: call.note ?? "",
          })),
      })),
    },
    idsByLabel: Object.fromEntries(inNotes.map(({ label, id }) => [label, id])),
  };
}

function hashWeek({ date, facts, idsByLabel }: LetterWeek, language: Language) {
  const text = JSON.stringify([RULES_VERSION, language, date, facts, idsByLabel]);
  return createHash("sha256").update(text).digest("hex");
}
