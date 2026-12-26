// Works out if a call is due. Nothing is stored or timed: it is the last call plus the chosen days.

export type CallChoice = {
  personId: string;
  /** Null means "Never". */
  everyDays: number | null;
  snoozedUntil: string | null;
};

export type MyCall = { personId: string; calledOn: string };

type DueCall = { personId: string; daysSince: number | null };

/** Dates look like 2026-12-26. Gives the one that has waited longest, or null. */
export function findDueCall(choices: CallChoice[], calls: MyCall[], today: string): DueCall | null {
  // One a day. After a call or "Tomorrow", the next person waits too.
  const isDoneForToday =
    calls.some(({ calledOn }) => calledOn === today) ||
    choices.some(({ snoozedUntil }) => snoozedUntil !== null && snoozedUntil > today);

  if (isDoneForToday) {
    return null;
  }

  const [longest] = choices
    .flatMap(({ personId, everyDays }) => {
      if (everyDays === null) {
        return [];
      }

      const lastCall = findLastCall(calls, personId);
      return [{ personId, lastCall, dueOn: lastCall ? addDays(lastCall, everyDays) : "" }];
    })
    .filter(({ dueOn }) => dueOn <= today)
    .sort((first, second) => first.dueOn.localeCompare(second.dueOn));

  return longest
    ? {
        personId: longest.personId,
        daysSince: longest.lastCall ? countDays(longest.lastCall, today) : null,
      }
    : null;
}

export function findLastCall(calls: MyCall[], personId: string) {
  return calls
    .filter((call) => call.personId === personId)
    .map(({ calledOn }) => calledOn)
    .sort()
    .at(-1);
}

export function addDays(date: string, days: number) {
  const later = new Date(date);
  later.setUTCDate(later.getUTCDate() + days);

  return later.toISOString().slice(0, 10);
}

function countDays(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / (24 * 60 * 60 * 1000));
}
