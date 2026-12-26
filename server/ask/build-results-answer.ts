// Answers questions about saved test results. No model writes a value here.

import { buildMessage, getMatchTitle, type About, type Wanted } from "@/server/ask/build-answer";
import { describeReading, getTestName } from "@/server/health/describe-reading";
import { getToday } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";
import type { Reading } from "@/server/health/get-readings";
import type { AskedItems } from "@/server/sarvam/request-items";
import type { AskAnswer } from "@/shared/schemas/ask";

const { answers } = phrases;

/** Each group holds one test, newest first. */
export function buildResultsAnswer(
  person: About,
  groups: Reading[][],
  { scope, rowIds }: Wanted,
  { topic, period, from_date: fromDate, to_date: toDate }: AskedItems,
): AskAnswer {
  if (groups.length === 0) {
    return buildMessage(answers.nothingTitle, answers.noResultsText(person.name));
  }

  const isPicked = (group: Reading[]) => group.some(({ id }) => rowIds.includes(id));
  const matches = scope === "all" ? groups : groups.filter(isPicked);

  // A test we can't match may be saved under another name, so everything is shown.
  if (matches.length === 0) {
    return listResults(answers.noResultMatchTitle(person.name, topic ?? answers.thatTest), groups);
  }

  const names = matches.map(([newest]) => getTestName(newest));
  const title =
    topic && scope === "some"
      ? getMatchTitle(topic, names, answers.resultsForTitle(person.name, topic))
      : answers.resultsTitle(person.name);

  if (!fromDate && !toDate) {
    return listResults(title, matches);
  }

  // Starts each test at its newest result inside the dates, so "before that" is still right.
  const inPeriod = matches
    .map((group) => group.slice(group.findIndex((reading) => isInPeriod(reading))))
    .filter(([newest]) => isInPeriod(newest));

  return inPeriod.length > 0
    ? listResults(title, inPeriod)
    : listResults(answers.noResultThenTitle(period ?? answers.thatTime), matches);

  function isInPeriod({ measured_on: date }: Reading) {
    return (!fromDate || date >= fromDate) && (!toDate || date <= toDate);
  }

  function listResults(listTitle: string, list: Reading[][]): AskAnswer {
    const today = getToday();

    return {
      kind: "results",
      title: listTitle,
      personId: person.id,
      results: list.map(([reading, before]) => describeReading(reading, before, today)),
    };
  }
}
