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
import { phrases } from "@/shared/phrases/en";
import type { Reading } from "@/server/health/get-readings";
import type { AskedItems } from "@/server/sarvam/request-items";

const { answers } = phrases;

/** Each group holds one test, newest first. */
export function buildResultsAnswer(
  person: About,
  groups: Reading[][],
  { scope, rowIds, isClosest }: Wanted,
  { topic, period, from_date: fromDate, to_date: toDate }: AskedItems,
): BuiltAnswer {
  if (groups.length === 0) {
    return buildMessage(answers.nothingTitle, answers.noResultsText(person.name));
  }

  const isPicked = (group: Reading[]) => group.some(({ id }) => rowIds.includes(id));
  const matches = scope === "all" ? groups : groups.filter(isPicked);

  // A test we can't match may be saved under another name, so everything is shown.
  if (matches.length === 0) {
    return listResults(answers.noResultMatchTitle(person.name, topic ?? answers.thatTest), groups);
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
    : listResults(answers.noResultThenTitle(period ?? answers.thatTime), matches);

  function isInPeriod({ measured_on: date }: Reading) {
    return (!fromDate || date >= fromDate) && (!toDate || date <= toDate);
  }

  function listFound(list: Reading[][]): BuiltAnswer {
    const results = list.map(([reading]) => ({
      name: getTestName(reading),
      value: formatValue(reading),
      reading,
    }));

    if (isClosest) {
      return listResults(describeClosest(results), list);
    }

    const facts = createResultFacts(person.name, results);
    return { ...listResults(answers.foundTitle(person.name), list), facts };
  }

  function listResults(sentence: string, list: Reading[][]): BuiltAnswer & { kind: "results" } {
    const today = getToday();

    return {
      kind: "results",
      sentence,
      language: "en",
      nextQuestions: [],
      personId: person.id,
      results: list.map(([reading, before]) => describeReading(reading, before, today)),
    };
  }
}
