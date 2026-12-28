// Gathers what the family has saved for a question, and gives each row a short label. Doses, times
// and values stay here, as what each blank stands for.

import { getTestName, formatValue } from "@/server/health/describe-reading";
import { describePrescribed, getCaution } from "@/server/medicines/describe-medicine";
import { formatDate } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";
import { joinNames } from "@/shared/phrases/join-names";
import { ANSWER_KINDS } from "@/server/sarvam/answer-kinds";
import type { Blanks } from "@/server/ask/check-answer";
import type { PersonRecords } from "@/server/ask/get-saved-items";
import type { Call } from "@/server/calls/get-calls";
import type { Family, FamilyMember } from "@/server/family/get-family";
import type { Reading } from "@/server/health/get-readings";
import type { PersonMedicine } from "@/server/medicines/get-medicines";
import type { Choice } from "@/server/sarvam/request-choice";
import type { PersonFacts } from "@/server/sarvam/request-answer";

const MOST_NOTES = 5;
const MOST_RESULTS_OF_ONE_TEST = 6;

// In English only: the whole sentence is translated afterwards.
const TIMES_IN_WORDS = {
  morning: "in the morning",
  noon: "at noon",
  evening: "in the evening",
  night: "at night",
  as_needed: "when needed",
};

type LabelledRow = { personId: string } & (
  | { kind: "note"; row: Call }
  | { kind: "medicine"; row: PersonMedicine }
  | { kind: "result"; row: Reading; before?: Reading }
);

export type CollectedFacts = {
  people: PersonFacts[];
  rows: Map<string, LabelledRow>;
  blanks: Blanks;
};

/** `me` is whoever is asking, because "last call" means their own. */
export function collectFacts(
  records: PersonRecords<FamilyMember>[],
  calls: Call[],
  { me, people: family }: Family,
  today: string,
): CollectedFacts {
  const rows: CollectedFacts["rows"] = new Map();
  const blanks: Blanks = {};
  const counts = { N: 0, M: 0, T: 0 };

  function addRow(letter: keyof typeof counts, row: LabelledRow) {
    counts[letter] += 1;
    const label = `${letter}${counts[letter]}`;
    rows.set(label, row);

    return label;
  }

  const people = records.map(({ person, medicines, tests }): PersonFacts => {
    const personCalls = calls.filter((call) => call.about_id === person.id);
    const myLastCall = personCalls.find((call) => call.caller_id === me.id);

    return {
      id: `P${family.findIndex(({ id }) => id === person.id) + 1}`,
      name: person.name,
      relation_to_asker: person.relation,
      is_asker: person.id === me.id,
      last_call: describeLastCall(person, personCalls, myLastCall, today),
      notes: personCalls
        .filter(({ note }) => note)
        .slice(0, MOST_NOTES)
        .map((call) => ({
          id: addRow("N", { kind: "note", personId: person.id, row: call }),
          date: formatDate(call.called_on, today),
          written_by:
            call.caller_id === me.id
              ? "you"
              : (family.find(({ id }) => id === call.caller_id)?.name ?? null),
          note: call.note ?? "",
        })),
      medicines: medicines.map((medicine) => {
        const id = addRow("M", { kind: "medicine", personId: person.id, row: medicine });
        const caution = getCaution(medicine, today, phrases);
        // Sarvam once invented what a medicine is for, and once gave a caution to the wrong one.
        // So both travel with the name.
        blanks[id] = [
          describePrescribed(medicine, phrases).name,
          medicine.purpose && `for ${medicine.purpose}`,
          caution && `(${lowerFirstLetter(caution.split(". ")[0])})`,
        ]
          .filter(Boolean)
          .join(" ");
        blanks[`${id}.when`] = describeWhen(medicine);

        return {
          id,
          name: medicine.name,
          for: medicine.purpose,
          taken: medicine.times,
          doctor: medicine.doctor_name,
          prescribed_on: formatDate(medicine.document_date, today),
          has_caution: caution !== null,
        };
      }),
      tests: tests.flatMap((group) =>
        group.slice(0, MOST_RESULTS_OF_ONE_TEST).map((reading, index) => {
          const id = addRow("T", {
            kind: "result",
            personId: person.id,
            row: reading,
            before: group[index + 1],
          });
          // The date travels with the value, because Sarvam once put one test's value on another's date.
          blanks[id] = `${formatValue(reading)} on ${formatDate(reading.measured_on, today)}`;

          return {
            id,
            name: getTestName(reading, phrases),
            date: formatDate(reading.measured_on, today),
            lab: reading.lab_name,
          };
        }),
      ),
    };
  });

  return { people, rows, blanks };
}

/** Leaves only what Sarvam chose, and only the kinds of record that such a question needs. */
export function keepChosen(people: PersonFacts[], choice: Choice) {
  const { kind, show, time_of_day: time } = choice;
  const { rows }: { rows: string[] } = ANSWER_KINDS[kind];
  const pick = <Row extends { id: string }>(name: string, all: Row[]) =>
    rows.includes(name) ? all.filter(({ id }) => show.includes(id)) : [];
  // One the paper gives no clear time for stays in, or a real night dose could be missing.
  const isTakenThen = ({ taken }: PersonFacts["medicines"][number]) =>
    !time || taken.length === 0 || taken.includes(time);
  // With none at that time, all of them are shown with their times, never "no medicine is saved".
  const isAnyTakenThen = people.some(({ medicines }) => medicines.some(isTakenThen));

  return people.map((person) => ({
    ...person,
    // Asked only "hi", Sarvam once said there was no news of anyone, because their notes are left out.
    last_call: kind === "how_someone_is" ? person.last_call : null,
    notes: pick("notes", person.notes),
    // Sarvam once left out one of two medicines taken at night, so our code lists them all.
    medicines: asksForEveryMedicine(choice)
      ? person.medicines.filter((medicine) => !isAnyTakenThen || isTakenThen(medicine))
      : addSameMedicine(pick("medicines", person.medicines), person.medicines),
    tests: pick("tests", person.tests),
  }));
}

/** "What does she take at night?" names no medicine, illness or doctor, so none may be missing. */
function asksForEveryMedicine({ kind, asked_by_name: name }: Choice) {
  return kind === "medicines" && !name;
}

/** A prescription can give one medicine in two doses. Showing one of them would hide the other. */
function addSameMedicine(
  picked: PersonFacts["medicines"],
  all: PersonFacts["medicines"],
): PersonFacts["medicines"] {
  return all.filter(({ name }) => picked.some((medicine) => medicine.name === name));
}

/** The medicines an answer may not leave out: all of them, or every dose of the one asked about. */
export function listNeededMedicines(choice: Choice, people: PersonFacts[]) {
  if (choice.kind !== "medicines") {
    return [];
  }

  return people.flatMap(({ medicines }) =>
    medicines
      .filter(
        ({ id, name }) =>
          asksForEveryMedicine(choice) ||
          medicines.some((other) => other.id !== id && other.name === name),
      )
      .map(({ id }) => id),
  );
}

/** Given everyone's names, Sarvam once said that Appa takes a medicine that is Paati's. */
export function leaveOutEmptyPeople(people: PersonFacts[]) {
  const withRows = people.filter(
    ({ notes, medicines, tests }) => notes.length + medicines.length + tests.length > 0,
  );

  return withRows.length > 0 ? withRows : people;
}

/** As it is said inside a sentence: "in the morning and at night, after food". */
function describeWhen({ times, times_written: timesWritten, food }: PersonMedicine) {
  const names = joinNames(
    times.map((time) => TIMES_IN_WORDS[time]),
    "en",
  );
  const written = timesWritten ? `as written: ${timesWritten}` : "with no time written";

  return [names || written, food && `${food} food`].filter(Boolean).join(", ");
}

function lowerFirstLetter(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** A whole sentence, because Sarvam once said that nobody had called when someone had. */
function describeLastCall(
  { name, isMe }: FamilyMember,
  allCalls: Call[],
  lastCall: Call | undefined,
  today: string,
) {
  if (isMe) {
    return null;
  }

  if (!lastCall) {
    return allCalls.some(({ note }) => note)
      ? `You haven’t told me about a call with ${name} yet.`
      : `I don’t have any news about ${name} yet. A call today would be a lovely way to find out.`;
  }

  const days = countDays(lastCall.called_on, today);

  if (days === 0) {
    return `You called ${name} today.`;
  }

  return `You last called ${name} ${days === 1 ? "yesterday" : `${days} days ago`}.`;
}

function countDays(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}
