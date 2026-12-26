// Turns what someone said into the draft they check. Works even when Sarvam gave no reply.

import { isPossibleReading } from "@/server/recaps/is-possible-reading";
import type { Reading, RecapReply } from "@/server/sarvam/request-recap";

export function buildRecapDraft(text: string, reply: RecapReply | null) {
  const problems = (reply?.problems ?? []).filter(({ exactWords }) => isInText(exactWords, text));
  const said = (reply?.readings ?? []).filter((reading) => isFromText(reading, text));
  const readings = said.map((reading) => ({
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
