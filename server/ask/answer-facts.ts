// The facts an answer may state, each behind a blank such as {medicines}. Sarvam words a sentence
// with the blanks, and our code fills them from the records.

import { formatDate, getToday } from "@/shared/format-date";
import { answerWords } from "@/shared/phrases/answer-words";
import type { Language } from "@/shared/languages";
import type { Phrases } from "@/shared/phrases/phrases";
import type { Reading } from "@/server/health/get-readings";
import type { PersonMedicine } from "@/server/medicines/get-medicines";
import type { TimeOfDay } from "@/shared/schemas/paper";

// With more names than this, a sentence is hard to follow. The list below it has them all.
const MOST_NAMES = 3;

/** What each blank stands for, as Sarvam is told. */
export const BLANK_MEANINGS = {
  person: "the person, as the asker calls them",
  medicines: "the name and strength of the medicine or medicines",
  count: "how many there are, as a number",
  when: "the times of day, and before or after food",
  purpose: "what the medicine is for",
  doctor: "the doctor who prescribed it",
  date: "the date on the prescription or report",
  test: "the name of the test",
  tests: "the names of the tests",
  value: "the result, with its unit",
};

export type BlankName = keyof typeof BLANK_MEANINGS;

export type AnswerFacts = {
  blanks: Partial<Record<BlankName, (language: Language) => string>>;
  /** Without these, the sentence would not answer the question. */
  mustUse: BlankName[];
  /** Our own sentence. The English one guides Sarvam, and the asker's is the one to fall back on. */
  plain: keyof Phrases["answers"]["plain"];
  /** A question about "it" makes sense only when the answer has one medicine. */
  isOneMedicine: boolean;
  /**
   * Medicines on the list with a caution. The sentence can't say they are taken, but leaving them
   * out in silence would make a part of the list sound like all of it.
   */
  askDoctorAbout?: string[];
};

/** "withCaution" are not stated as taken, because the family may no longer take them. */
export function createMedicineFacts(
  person: string,
  medicines: PersonMedicine[],
  timeOfDay: TimeOfDay | null,
  withCaution: PersonMedicine[] = [],
): AnswerFacts {
  const [first] = medicines;
  const list = createNameBlank("medicines", medicines.map(getFullName));
  const hasSameTimes = medicines.every(({ times }) => String(times) === String(first.times));
  const hasSameFood = medicines.every(({ food }) => food === first.food);
  const times = timeOfDay ? [timeOfDay] : hasSameTimes ? first.times : [];
  const isOneMedicine = medicines.length === 1;
  const { purpose } = first;

  return {
    blanks: {
      person: () => person,
      ...list.blank,
      ...(times.length > 0 && {
        when: (language: Language) =>
          describeWhen(times, hasSameFood ? first.food : null, language),
      }),
      ...(isOneMedicine && purpose && { purpose: () => purpose }),
      ...createSourceBlanks(medicines),
    },
    mustUse: timeOfDay ? [list.name, "when"] : [list.name],
    plain: chooseTakes(list.name === "count", Boolean(isOneMedicine && purpose), times.length > 0),
    isOneMedicine,
    askDoctorAbout: [...new Set(withCaution.map(getFullName))],
  };
}

function chooseTakes(
  isCount: boolean,
  hasPurpose: boolean,
  hasTimes: boolean,
): AnswerFacts["plain"] {
  if (isCount) {
    return hasTimes ? "takesCountWhen" : "takesCount";
  }

  if (hasPurpose) {
    return hasTimes ? "takesForWhen" : "takesFor";
  }

  return hasTimes ? "takesWhen" : "takes";
}

/** Null when a paper doesn't name its doctor, because then there is no one doctor to state. */
export function createPrescriberFacts(
  person: string,
  medicines: PersonMedicine[],
): AnswerFacts | null {
  const source = createSourceBlanks(medicines);

  if (!source.doctor) {
    return null;
  }

  const list = createNameBlank("medicines", medicines.map(getFullName));

  return {
    blanks: { person: () => person, ...list.blank, ...source },
    mustUse: ["doctor", list.name],
    plain: `prescribed${list.name === "count" ? "Count" : ""}${source.date ? "On" : ""}`,
    isOneMedicine: medicines.length === 1,
  };
}

/** One result is stated in full. For more than one, the sentence only says which tests they are. */
export function createResultFacts(
  person: string,
  results: { name: string; value: string; reading: Reading }[],
): AnswerFacts {
  const [{ name, value, reading }] = results;

  if (results.length === 1) {
    return {
      blanks: {
        person: () => person,
        test: () => name,
        value: () => value,
        date: (language) => formatDate(reading.measured_on, getToday(), language),
      },
      mustUse: ["test", "value", "date"],
      plain: "result",
      isOneMedicine: false,
    };
  }

  const list = createNameBlank(
    "tests",
    results.map((result) => result.name),
  );

  return {
    blanks: { person: () => person, ...list.blank },
    mustUse: [list.name],
    plain: list.name === "count" ? "resultsCount" : "results",
    isOneMedicine: false,
  };
}

function createNameBlank(blankName: "medicines" | "tests", names: string[]) {
  // The same medicine from two doctors is named once.
  const different = [...new Set(names)];

  return different.length > MOST_NAMES
    ? { name: "count" as const, blank: { count: () => String(different.length) } }
    : {
        name: blankName,
        blank: { [blankName]: (language: Language) => joinNames(different, language) },
      };
}

/** The doctor only when every paper names one, and the date only when it is the same for all. */
function createSourceBlanks(medicines: PersonMedicine[]): AnswerFacts["blanks"] {
  const doctors = [...new Set(medicines.map((medicine) => medicine.doctor_name))];
  const dates = [...new Set(medicines.map((medicine) => medicine.document_date))];

  if (doctors.some((doctor) => !doctor)) {
    return {};
  }

  return {
    doctor: (language) =>
      joinNames(
        doctors.flatMap((doctor) => doctor ?? []),
        language,
      ),
    ...(dates.length === 1 && {
      date: (language: Language) => formatDate(dates[0], getToday(), language),
    }),
  };
}

function getFullName({ name, strength }: PersonMedicine) {
  return [name, strength].filter(Boolean).join(" ");
}

function describeWhen(times: TimeOfDay[], food: PersonMedicine["food"], language: Language) {
  const words = answerWords[language];
  const foodText = words.food[food as keyof typeof words.food] ?? "";
  const timesText = joinNames(
    times.map((time) => words.times[time]),
    language,
  );

  return [timesText, foodText].filter(Boolean).join(", ");
}

/** Our own words, added after the sentence. Empty when nothing on the list has a caution. */
export function describeCautions({ askDoctorAbout = [] }: AnswerFacts, language: Language) {
  return askDoctorAbout.length > 0
    ? ` ${answerWords[language].askDoctorAbout(joinNames(askDoctorAbout, language))}`
    : "";
}

/** Only English gets an "and". Elsewhere its place depends on the words around it. */
function joinNames(names: string[], language: Language) {
  return language === "en" ? new Intl.ListFormat("en").format(names) : names.join(", ");
}
