// Sorts a lab test into the kinds we follow over time. Mixing two kinds of sugar test would
// mislead, so a sugar test that doesn't say which kind it is gives "", and a person chooses.

import type { ReadingKind } from "@/shared/schemas/paper";

export function readTestKind(test: string): ReadingKind | "" {
  const name = test.toLowerCase();

  if (/hba1c|a1c|glycated|glycosylated/.test(name)) {
    return "hba1c";
  }

  const isSugar = /sugar|glucose/.test(name) || /\b(fbs|ppbs|rbs|fbg|ppbg|rbg)\b/.test(name);

  // Sugar in urine and the estimated average are different measurements.
  if (!isSugar || /urine|average|estimated|tolerance/.test(name)) {
    return "lab";
  }

  const kinds: ReadingKind[] = [];

  if (/fasting|before food|\bfb[sg]\b/.test(name)) {
    kinds.push("sugar_fasting");
  }

  if (/after food|post|\bpp|\bpc\b/.test(name)) {
    kinds.push("sugar_after_food");
  }

  if (/random|\brb[sg]\b/.test(name)) {
    kinds.push("sugar_random");
  }

  return kinds.length === 1 ? kinds[0] : "";
}
