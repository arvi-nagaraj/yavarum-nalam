// Turns what someone said into the draft they check. Works even when Sarvam gave no reply.

import { findClearReadings } from "@/server/recaps/find-clear-readings";
import { isPossibleReading } from "@/server/recaps/is-possible-reading";
import type { Reading, RecapReply } from "@/server/sarvam/request-recap";

export function buildRecapDraft(text: string, reply: RecapReply | null) {
  const problems = (reply?.problems ?? []).filter(({ exactWords }) => isInText(exactWords, text));
  const fromSarvam = (reply?.readings ?? []).filter((reading) => isFromText(reading, text));
  const missed = findClearReadings(text).filter(
    (reading) => !fromSarvam.some((known) => isSameReading(known, reading)),
  );
  const readings = [...fromSarvam, ...missed].map((reading) => ({
    ...reading,
    // Shown to the person as misheard. canSaveReading keeps it out of the records.
    isMisheard: !isPossibleReading(reading),
    // Without digits in the words, our code can't tell a spoken number from an invented one.
    needsCheck: findNumbers(reading.exactWords).length === 0,
  }));
  const hasSomethingToSave = problems.length > 0 || readings.some(({ isMisheard }) => !isMisheard);

  return { heardText: text, problems, readings, shouldOfferPlainNote: !hasSomethingToSave };
}

export function canSaveReading(
  reading: { isMisheard: boolean; needsCheck: boolean },
  hasPersonCheckedNumber: boolean,
) {
  return !reading.isMisheard && (!reading.needsCheck || hasPersonCheckedNumber);
}

function isFromText({ value, value2, exactWords }: Reading, text: string) {
  const numbers = findNumbers(exactWords);

  if (!isInText(exactWords, text)) {
    return false;
  }

  // Numbers can be spoken as words, such as "நூத்தி முப்பத்தி எட்டு". needsCheck marks those.
  return (
    numbers.length === 0 || [value, value2].every((part) => part === null || numbers.includes(part))
  );
}

function findNumbers(words: string) {
  return words.match(/\d+(\.\d+)?/g)?.map(Number) ?? [];
}

function isInText(exactWords: string, text: string) {
  return exactWords.trim() !== "" && text.includes(exactWords.trim());
}

/** Sugar 84 and weight 84 are two readings, but fasting sugar 84 and sugar 84 are one. */
function isSameReading(first: Reading, second: Reading) {
  const [firstTest, secondTest] = [first, second].map(({ kind }) => kind.split("_")[0]);
  const isSameTest = firstTest === secondTest || firstTest === "lab";

  return isSameTest && first.value === second.value && first.value2 === second.value2;
}
