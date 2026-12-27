// The questions on Home. Sarvam writes them from what is saved, once, and they are kept until the
// family's medicines or tests change, so opening Home is quick and costs nothing.

import { SCRIPTS } from "@/shared/scripts";
import type { Language } from "@/shared/languages";
import { getRequestLanguage } from "@/server/language/request-language";
import { createHash } from "node:crypto";
import { cache } from "react";
import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { trackAiRun } from "@/server/ai-runs/track-ai-run";
import { getRecords, listSavedItems, type SavedItem } from "@/server/ask/get-saved-items";
import { requireFamily, type Family } from "@/server/family/get-family";
import { fillForm } from "@/server/sarvam/fill-form";
import {
  NAME_PLACE,
  parseReadyQuestions,
  READY_QUESTIONS_MODEL,
  requestReadyQuestions,
  type WrittenQuestion,
} from "@/server/sarvam/request-ready-questions";

const MOST_SHOWN = 4;
const QUESTIONS_FOR_EACH_PERSON = 2;
const LONGEST_QUESTION_LETTERS = 120;
/** Raise it when the rules below change, so every family gets new questions. */
const RULES_VERSION = 4;

const savedQuestionsSchema = z.array(z.object({ person_id: z.string(), text: z.string() }));
type SavedQuestions = z.infer<typeof savedQuestionsSchema>;

/** The saved ones. A page can start this before it knows the family. */
export const readSavedQuestions = cache(async (language: Language) => {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("ready_questions")
    .select("made_from,questions")
    .eq("language", language);

  // Home still works without these, so a problem here must not stop the page.
  if (error) {
    console.warn(`database ready_questions failed: ${error.code}`);
    return null;
  }

  return data.at(0) ?? null;
});

/** Null when they must be written again, because something was saved or removed since. */
export async function findReadyQuestions(family: Family, items: SavedItem[], language: Language) {
  const saved = await readSavedQuestions(language);

  return saved?.made_from === describeItems(items)
    ? showToViewer(savedQuestionsSchema.parse(saved.questions), family)
    : null;
}

/** How many are on their way, so Home can keep room for them. */
export function countExpectedQuestions({ people }: Family, items: SavedItem[]) {
  const counts = people
    .filter(({ isMe }) => !isMe)
    .map(({ id }) => items.filter(({ personId }) => personId === id).length)
    .map((count) => Math.min(count, QUESTIONS_FOR_EACH_PERSON));

  return Math.min(
    MOST_SHOWN,
    counts.reduce((total, count) => total + count, 0),
  );
}

export async function writeReadyQuestions() {
  const family = await requireFamily();
  const language = await getRequestLanguage();
  const items = listSavedItems(await getRecords(family.people));

  if (items.length === 0) {
    return { questions: [] };
  }

  const people = family.people
    .map(({ id }) => ({ id, items: items.filter(({ personId }) => personId === id) }))
    .filter((person) => person.items.length > 0)
    .map((person, index) => ({ ...person, label: `P${index + 1}` }));
  const request = people.map(({ label, items: own }) => ({
    id: label,
    medicines: own
      .filter(({ kind }) => kind === "medicine")
      .map(({ label: id, name, purpose }) => ({ id, name, purpose })),
    tests: own.filter(({ kind }) => kind === "test").map(({ label: id, name }) => ({ id, name })),
  }));

  const written = await trackAiRun({ pipeline: "home", model: READY_QUESTIONS_MODEL }, () =>
    fillForm((problem) => requestReadyQuestions(request, language, problem), parseReadyQuestions),
  );
  const questions = (written?.questions ?? []).flatMap((question) => {
    const person = people.find(({ label }) => label === question.person);
    const item = person?.items.find(({ label }) => label === question.item);
    return person && item && isUsable(question, item, language)
      ? { person_id: person.id, text: question.text.trim() }
      : [];
  });

  if (questions.length > 0) {
    const { error } = await (
      await createServerSupabase()
    ).rpc("save_ready_questions", {
      made_from: describeItems(items),
      questions,
      question_language: language,
    });

    if (error) {
      console.warn(`database save_ready_questions failed: ${error.code}`);
    }
  }

  return { questions: showToViewer(questions, family) };
}

/** It must be about the saved item it says, and hold no number that Sarvam added. */
export function isUsable(
  { text }: WrittenQuestion,
  item: Pick<SavedItem, "name" | "kind">,
  language: Language,
) {
  const rest = text.toLowerCase().replaceAll(item.name.toLowerCase(), "");

  return (
    rest.length < text.length &&
    // Sarvam sometimes asks when a test is "taken", as if it were a medicine.
    (item.kind === "medicine" || language !== "en" || /\bresults?\b/.test(rest)) &&
    SCRIPTS[language].test(rest.replace(NAME_PLACE, "")) &&
    !/\d/.test(rest) &&
    text.split(NAME_PLACE).length === 2 &&
    text.trim().endsWith("?") &&
    text.length <= LONGEST_QUESTION_LETTERS
  );
}

/** Uses the viewer's own word for each person, and takes turns so nobody fills the list. */
function showToViewer(questions: SavedQuestions, { people }: Family) {
  const lists = people
    .filter(({ isMe }) => !isMe)
    .map(({ id, name }) =>
      questions
        .filter((question) => question.person_id === id)
        .map(({ text }) => text.replace(NAME_PLACE, () => name)),
    );
  const longest = Math.max(0, ...lists.map((list) => list.length));
  const turns = Array.from({ length: longest }, (empty, turn) =>
    lists.flatMap((list) => list[turn] ?? []),
  );

  return turns.flat().slice(0, MOST_SHOWN);
}

/** Changes when a medicine or test is added, renamed or removed, or belongs to someone else. */
function describeItems(items: SavedItem[]) {
  const rows = items
    .map(({ personId, kind, name, purpose }) => [personId, kind, name, purpose])
    .toSorted();
  const text = JSON.stringify([RULES_VERSION, rows]);
  return createHash("sha256").update(text).digest("hex");
}
