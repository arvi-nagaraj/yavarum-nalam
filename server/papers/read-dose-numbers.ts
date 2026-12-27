// "0-1-0" always means the same, so our code reads it. Sarvam reads everything else about times.

import type { TimeOfDay } from "@/shared/schemas/paper";

const DOSE_NUMBERS = /^\s*[01](?:\s*[-–]\s*[01]){2,3}\s*$/;
const THREE_TIMES: TimeOfDay[] = ["morning", "noon", "night"];
const FOUR_TIMES: TimeOfDay[] = ["morning", "noon", "evening", "night"];

/** Null for anything else, such as "BD", or "2-0-1", where the amount matters too. */
export function readDoseNumbers(written: string): TimeOfDay[] | null {
  if (!DOSE_NUMBERS.test(written)) {
    return null;
  }

  const numbers = written.match(/[01]/g) ?? [];
  const times = numbers.length === 3 ? THREE_TIMES : FOUR_TIMES;

  return times.filter((_time, index) => numbers[index] === "1");
}
