// Finds words that only a doctor may say, and numbers that nobody gave. Answers and reminders are
// both checked with it, because Sarvam can write either from a note.

// Advice to give or skip something, in place of saying what is saved.
const ADVICE =
  /\b(?:can|could|should|may|must|(?:okay|ok|fine|need|needs|better) to) (?:take|skip|give|have|leave out|miss|double|change)\b|\b(?:give|skip|miss) (?:(?:her|him|them) )?(?:\{M|it\b|this\b|that\b|the (?:medicine|tablet|pill|dose))|\bno longer (?:take|taking|need|use|has to|have to|on\b)|(?:\bnot|n['’]t) need (?:\{M|it\b|the (?:medicine|tablet|pill))|\b(?:keep|continue|start) (?:taking|giving)\b/i;
const AMOUNT =
  /\b(?:one|two|three|four|five|half|\d+)(?: an?)? (?:tablets?|pills?|capsules?|doses?|drops?|spoons?|teaspoons?|units?|ml|mg|mcg)\b|\b(?:once|twice|thrice|(?:two|three|four|\d+) times) (?:a|per|every|each) (?:day|week|night)\b|\bevery (?:\w+ )?hours?\b/i;
// Said about a test, these words judge it. Said about someone's day, they don't.
const RESULT_VERDICT =
  /\b(?:fine|good|bad|great|okay|elevated|raised|improv(?:ed|ing)|better|worse|worry|worrying|under control|in control|within range|in range|on track)\b/i;
const LOOKS_FINE = /\blooks? (?:fine|good|bad|great|okay|normal|better|worse)\b/i;

// "Ask whether she should still take it" leaves it to the doctor, and so does "before you give it".
const LEFT_TO_A_DOCTOR = /\b(?:whether|before|ask(?: \S+){0,4} if)\b[^.?]*/gi;

/** The first words that give advice, an amount or a verdict, or undefined. */
export function findUnsafeWords(text: string, { isAboutResults = false } = {}) {
  const ownWords = text.replace(LEFT_TO_A_DOCTOR, " ");

  return (
    ownWords.match(ADVICE)?.[0] ??
    text.match(AMOUNT)?.[0] ??
    text.match(LOOKS_FINE)?.[0] ??
    (isAboutResults ? ownWords.match(RESULT_VERDICT)?.[0] : undefined)
  );
}

/** The first number that isn't in what Sarvam was given. "HbA1c" is a word, not the number 1. */
export function findInventedNumber(text: string, given: string) {
  const givenWords = listWordsWithNumbers(given);

  return listWordsWithNumbers(text).find((word) => !givenWords.includes(word));
}

function listWordsWithNumbers(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).filter((word) =>
    /\p{N}/u.test(word),
  );
}
