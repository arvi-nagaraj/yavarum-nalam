// Turns "for 60 days" into 60 and "8 weeks" into 56. Anything unclear gives null.

const DAYS_PER_WEEK = 7;

export function countDays(text: string | null | undefined) {
  const match = /^\D*(\d+)\s*(day|week)s?\D*$/i.exec(text ?? "");

  if (!match) {
    return null;
  }

  const [, amount, unit] = match;

  return Number(amount) * (unit.toLowerCase() === "week" ? DAYS_PER_WEEK : 1);
}
