// Turns what someone said into the draft they check. Works even when Sarvam gave no reply.

import { findClearReadings } from "@/server/recaps/find-clear-readings";
import { isPossibleReading } from "@/server/recaps/is-possible-reading";
import type { RecapReply } from "@/server/sarvam/request-recap";

type Reading = RecapReply["readings"][number];

export function buildRecapDraft(text: string, reply: RecapReply | null) {
  const problems = (reply?.problems ?? []).filter(({ exactWords }) => isInText(exactWords, text));
  const fromSarvam = (reply?.readings ?? []).filter((reading) => isFromText(reading, text));
  const missed = findClearReadings(text).filter(
    (reading) => !fromSarvam.some((known) => hasSameNumbers(known, reading)),
  );
  const readings = [...fromSarvam, ...missed].map((reading) => ({
    ...reading,
    // Shown to the person as misheard. canSaveReading keeps it out of the records.
    isMisheard: !isPossibleReading(reading),
  }));
  const hasSomethingToSave = problems.length > 0 || readings.some(canSaveReading);

  return { heardText: text, problems, readings, shouldOfferPlainNote: !hasSomethingToSave };
}

export function canSaveReading(reading: { isMisheard: boolean }) {
  return !reading.isMisheard;
}

function isFromText({ value, value2, exactWords }: Reading, text: string) {
  const numbers = exactWords.match(/\d+(\.\d+)?/g)?.map(Number);

  if (!isInText(exactWords, text)) {
    return false;
  }

  // Numbers can be spoken as words, such as "நூத்தி முப்பத்தி எட்டு". The person checks those.
  return !numbers || [value, value2].every((part) => part === null || numbers.includes(part));
}

function isInText(exactWords: string, text: string) {
  return exactWords.trim() !== "" && text.includes(exactWords.trim());
}

function hasSameNumbers(first: Reading, second: Reading) {
  return first.value === second.value && first.value2 === second.value2;
}
