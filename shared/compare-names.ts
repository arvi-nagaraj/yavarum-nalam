// Compares names of people and doctors as they appear on papers: "Mrs. AKHILA R." is "Akhila".
// It only suggests. A person always confirms whose paper it is.

const TITLE = /^\s*(mrs|mr|ms|miss|master|baby|smt|shri|sri|kumari|dr|prof)\b\.?\s*/i;

/** "Akhila R" for "Mrs. Akhila R". */
export function removeTitle(name: string) {
  return name.replace(TITLE, "").trim();
}

/** True for "Akhila R" and "Akhila Raman", because a paper may leave out part of a name. */
export function couldBeSameName(firstName: string, secondName: string) {
  const firstWords = splitName(firstName);
  const secondWords = splitName(secondName);
  const [shorter, longer] =
    firstWords.length < secondWords.length ? [firstWords, secondWords] : [secondWords, firstWords];

  return shorter.length > 0 && shorter.every((word) => longer.includes(word));
}

/** Ignores titles, capitals, punctuation and single letters, which are initials. */
function splitName(name: string) {
  const words =
    removeTitle(name)
      .toLowerCase()
      .match(/[\p{Letter}\p{Mark}]+/gu) ?? [];

  return words.filter((word) => word.length > 1);
}
