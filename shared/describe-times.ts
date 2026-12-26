// Says when to take a medicine, such as "Morning and night, after food".

import { phrases } from "@/shared/phrases/en";
import type { TimeOfDay } from "@/shared/schemas/paper";

const { answers, medicines } = phrases;

type WhenToTake = { times: TimeOfDay[]; timesWritten: string; food: string };

/** With no known times, it repeats the paper's own words instead of working them out. */
export function describeTimes({ times, timesWritten, food }: WhenToTake) {
  const names = times.map((time) => answers.times[time]);
  const when = new Intl.ListFormat("en").format(names) || timesWritten || answers.noTime;
  const foodText = medicines.food[food as keyof typeof medicines.food] ?? "";
  const sentence = [when, foodText].filter(Boolean).join(", ");

  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}
