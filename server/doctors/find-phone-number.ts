/**
 * Gives the first number that can be called, as digits, from what a paper says: "0452 000 0000 /
 * 98400 12345". Null when there is none, or it is too short to call from another city.
 */
export function findPhoneNumber(written: string) {
  const parts = written.match(/\+?\d[\d\s().-]*/g) ?? [];
  const numbers = parts.map((part) => part.replace(/[^\d+]/g, ""));

  return numbers.find((number) => /^\+?\d{10,13}$/.test(number)) ?? null;
}
