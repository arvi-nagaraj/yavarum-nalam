// Spots a number that can't be a real measurement, so it was misheard or mistyped.
// The limits are deliberately wide. They say nothing about whether a value is healthy.

import type { RecapReply } from "@/server/sarvam/request-recap";

type Reading = Pick<RecapReply["readings"][number], "kind" | "value" | "value2">;

const LIMITS = {
  bp: [40, 300],
  sugar_fasting: [10, 1500],
  sugar_after_food: [10, 1500],
  sugar_random: [10, 1500],
  hba1c: [2, 25],
  weight: [1, 400],
  lab: [0, Infinity],
};
const SECOND_BP_LIMITS = [20, 200];

export function isPossibleReading({ kind, value, value2 }: Reading) {
  if (kind === "bp") {
    return (
      value2 !== null &&
      isWithin(value, LIMITS.bp) &&
      isWithin(value2, SECOND_BP_LIMITS) &&
      value > value2
    );
  }

  return isWithin(value, LIMITS[kind]);
}

function isWithin(value: number, [lowest, highest]: number[]) {
  return value >= lowest && value <= highest;
}
