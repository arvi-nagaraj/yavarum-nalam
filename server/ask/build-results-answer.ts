// Answers questions about saved test results. No model writes a value here.

import { createResultFacts } from "@/server/ask/answer-facts";
import {
  buildMessage,
  describeClosest,
  type About,
  type BuiltAnswer,
  type Wanted,
} from "@/server/ask/build-answer";
import { describeReading, formatValue, getTestName } from "@/server/health/describe-reading";
import { getToday } from "@/shared/format-date";
import { fill } from "@/shared/phrases/fill";
import type { Phrases } from "@/shared/phrases/phrases";
import type { Reading } from "@/server/health/get-readings";
import type { AskedItems } from "@/server/sarvam/request-items";

/** Each group holds one test, newest first. */
export function buildResultsAnswer(
  person: About,
  groups: Reading[][],
  { scope, rowIds, isClosest }: Wanted,
  { topic, period, from_date: fromDate, to_date: toDate }: AskedItems,
  phrases: Phrases,
): BuiltAnswer {
  const { answers } = phrases;

  if (groups.length === 0) {
    return buildMessage(answers.nothingTitle, fill(answers.noResultsText, { person: person.name }));
  }

  const isPicked = (group: Reading[]) => group.some(({ id }) => rowIds.includes(id));
  const matches = scope === "all" ? groups : groups.filter(isPicked);

  // A test we can't match may be saved under another name, so everything is shown.
  if (matches.length === 0) {
    return listResults(
      fill(answers.noResultMatchTitle, { person: person.name, topic: topic ?? answers.thatTest }),
      groups,
    );
  }

  if (!fromDate && !toDate) {
    return listFound(matches);
  }

  // Starts each test at its newest result inside the dates, so "before that" is still right.
  const inPeriod = matches
    .map((group) => group.slice(group.findIndex((reading) => isInPeriod(reading))))
    .filter(([newest]) => isInPeriod(newest));

  return inPeriod.length > 0
    ? listFound(inPeriod)
    : listResults(fill(answers.noResultThenTitle, { period: period ?? answers.thatTime }), matches);

  function isInPeriod({ measured_on: date }: Reading) {
    return (!fromDate || date >= fromDate) && (!toDate || date <= toDate);
  }

  function listFound(list: Reading[][]): BuiltAnswer {
    const results = list.map(([reading]) => ({
      name: getTestName(reading, phrases),
      value: formatValue(reading),
      reading,
    }));

    if (isClosest) {
      return listResults(describeClosest(results, phrases), list);
    }

    const facts = createResultFacts(person.name, results);
    return { ...listResults(fill(answers.foundTitle, { person: person.name }), list), facts };
  }

  function listResults(sentence: string, list: Reading[][]): BuiltAnswer & { kind: "results" } {
    const today = getToday();

    return {
      kind: "results",
      sentence,
      language: phrases.language,
      nextQuestions: [],
      personId: person.id,
      results: list.map(([reading, before]) => describeReading(reading, before, today, phrases)),
    };
  }
}
