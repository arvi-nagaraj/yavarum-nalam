// Says when to take a medicine, such as "Morning and night, after food".

import { fill } from "@/shared/phrases/fill";
import { joinNames } from "@/shared/phrases/join-names";
import type { Phrases } from "@/shared/phrases/phrases";
import type { TimeOfDay } from "@/shared/schemas/paper";

type WhenToTake = { times: TimeOfDay[]; timesWritten: string; food: string };

/** With no known times, it repeats the paper's own words instead of working them out. */
export function describeTimes({ times, timesWritten, food }: WhenToTake, phrases: Phrases) {
  const { answers, medicines } = phrases;
  const names = times.map((time) => answers.times[time]);
  const when = joinNames(names, phrases.language) || timesWritten || answers.noTime;
  const foodText = medicines.food[food as keyof typeof medicines.food] ?? "";
  const sentence = [when, foodText].filter(Boolean).join(", ");

  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

/** "for 5 days". */
export function describeDays(days: number | string, check: Phrases["check"]) {
  return String(days) === "1" ? check.forOneDay : fill(check.forDays, { days });
}
