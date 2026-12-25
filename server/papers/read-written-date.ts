// Turns a date written on a paper into 2026-10-03. Indian papers write the day first.
// Anything unclear gives null, so a person fills it in.

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

const NUMBER_DATE = /(?<![\d/.-])(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{4}|\d{2})(?![\d/-])/g;
const WORD_DATE =
  /(?<!\d)(\d{1,2})(?:st|nd|rd|th)?[\s-]+([a-z]{3,9})[.,]?[\s-]+(\d{4}|\d{2})(?!\d)/gi;

export function readWrittenDate(text: string | null | undefined) {
  const matches = [...(text ?? "").matchAll(NUMBER_DATE), ...(text ?? "").matchAll(WORD_DATE)];

  // With two dates in the text, choosing one would be a guess.
  if (matches.length !== 1) {
    return null;
  }

  const [, day, month, year] = matches[0];
  const fullYear = year.length === 2 ? `20${year}` : year;

  return buildDate(Number(fullYear), readMonth(month), Number(day));
}

function readMonth(month: string) {
  if (/^\d+$/.test(month)) {
    return Number(month);
  }

  return MONTHS.findIndex((name) => name.startsWith(month.toLowerCase())) + 1;
}

function buildDate(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  // JavaScript turns 31 February into 3 March, so an impossible date comes back changed.
  const isPossible = date.getUTCMonth() === month - 1 && date.getUTCDate() === day;

  return isPossible ? date.toISOString().slice(0, 10) : null;
}
