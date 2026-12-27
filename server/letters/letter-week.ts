// Works out which week a letter is about. Dates look like 2026-12-27.

import { addDays } from "@/server/calls/find-due-call";

const DAYS_IN_A_WEEK = 7;

/** The last Sunday. A sample family lives for a day, so its letter is always for today. */
export function findLetterDate(today: string, isSample: boolean) {
  return isSample ? today : addDays(today, -new Date(today).getUTCDay());
}

/** The seven days before the letter. Sunday's own calls go in the next one. */
export function isInLetterWeek(calledOn: string, letterDate: string) {
  return calledOn < letterDate && calledOn >= addDays(letterDate, -DAYS_IN_A_WEEK);
}
