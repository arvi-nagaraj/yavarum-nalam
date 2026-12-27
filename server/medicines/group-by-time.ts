// Puts medicines in the order of the day, because that is how people take them.

import { TIMES_OF_DAY, type TimeOfDay } from "@/shared/schemas/paper";
import type { PersonMedicine } from "@/server/medicines/get-medicines";

/** Null holds medicines with no known time, which are never guessed. */
export type TimeGroup = { time: TimeOfDay | null; medicines: PersonMedicine[] };

/** One taken twice a day is in two groups, so no group leaves anything out. */
export function groupByTime(medicines: PersonMedicine[]): TimeGroup[] {
  return [
    ...TIMES_OF_DAY.map((time) => ({
      time,
      medicines: medicines.filter(({ times }) => times.includes(time)),
    })),
    { time: null, medicines: medicines.filter(({ times }) => times.length === 0) },
  ].filter((group) => group.medicines.length > 0);
}
