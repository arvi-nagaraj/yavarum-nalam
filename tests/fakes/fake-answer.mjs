// Stands in for Sarvam when Ask chooses records and writes an answer. Simple word rules, so it says
// nothing about how helpful the real answers are.

import { chooseType } from "./fake-intent.mjs";

const KINDS = {
  ask_recent_news: "how_someone_is",
  ask_advice: "medicine_decision",
  ask_medicines: "medicines",
  ask_prescriber: "medicines",
  ask_readings: "results",
  unknown: "small_talk",
};

/** @param {{ question: string, people: object[], earlier_shown: string[] }} input */
export function createFakeChoice({ question, people, earlier_shown: shown }) {
  const kind = KINDS[chooseType(question)] ?? "small_talk";
  const words = question.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
  const isNamed = (text) =>
    (text.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []).some((word) => words.includes(word));
  const list = (rowKind) => people.flatMap((person) => person[rowKind]);
  const choose = (rows, getText) => {
    const named = rows.filter((row) => isNamed(getText(row)));
    return (named.length > 0 ? named : rows).map(({ id }) => id);
  };

  const medicines = choose(list("medicines"), (row) => `${row.name} ${row.for ?? ""}`);
  const isAboutLast = shown.length > 0 && /\b(that|it)\b/i.test(question);
  const show = {
    how_someone_is: [...list("notes").map(({ id }) => id), ...medicines],
    medicines: isAboutLast ? shown : medicines,
    medicine_decision: medicines,
    results: choose(list("tests"), ({ name }) => name),
    small_talk: [],
  }[kind];

  return JSON.stringify({
    wants: question,
    kind,
    time_of_day: null,
    asked_by_name: isAboutLast || medicines.length < list("medicines").length ? question : null,
    show,
  });
}

/** @param {{ people: object[] }} input */
export function createFakeAnswer({ people }) {
  const parts = people.flatMap(({ name, notes, medicines, tests }) => [
    ...notes
      .slice(0, 1)
      .map(({ written_by: writer, note }) => `${name}: ${writer} noted "${note}".`),
    ...(medicines.length > 0
      ? [`${name} takes ${medicines.map(({ id }) => `{${id}}`).join(" and ")}.`]
      : []),
    ...tests.map(({ id, name: test }) => `${name}: ${test} was {${id}}.`),
  ]);

  return JSON.stringify({
    answer: parts.slice(0, 3).join(" ") || "I can help with what your family has saved.",
    next_questions: people.length === 1 ? [`What does ${people[0].name} take?`] : [],
  });
}
