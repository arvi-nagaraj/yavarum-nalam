/** "12 December", or "12 December 2025" when it isn't this year. Both dates look like 2026-12-12. */
export function formatDate(date: string, today: string, language = "en") {
  const isThisYear = date.slice(0, 4) === today.slice(0, 4);

  return new Intl.DateTimeFormat(`${language}-IN`, {
    day: "numeric",
    month: "long",
    year: isThisYear ? undefined : "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
}

/** For words from a prescription, which may be a date or only something like "after 1 month". */
export function formatWrittenDate(words: string, today: string, language: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(words) ? formatDate(words, today, language) : words;
}

const INDIAN_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });

/** Today in India, such as 2026-12-26. */
export function getToday() {
  return INDIAN_DATE.format(new Date());
}
