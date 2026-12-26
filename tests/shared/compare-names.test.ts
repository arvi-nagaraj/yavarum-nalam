import { expect, it } from "vitest";
import { couldBeSameName, removeTitle } from "@/shared/compare-names";

it.each([
  ["Mrs. Akhila R", "AKHILA R.", true],
  ["Akhila", "Mrs Akhila Raman", true],
  ["Dr. R. Kumar", "Dr. Kumar", true],
  ["Akhila", "Akila", false],
  ["Ramesh K", "Akhila R", false],
  ["Dr. Kumar", "Dr. Meena", false],
  // Initials alone say nothing.
  ["R", "R", false],
  ["", "Akhila", false],
  ["Mrs.", "Mrs.", false],
])("%s and %s: %s", (first, second, expected) => {
  expect(couldBeSameName(first, second)).toBe(expected);
  expect(couldBeSameName(second, first)).toBe(expected);
});

it("removes a title, and not the start of a name", () => {
  expect(removeTitle("Mrs. Akhila R")).toBe("Akhila R");
  expect(removeTitle("Srinivasan")).toBe("Srinivasan");
  expect(removeTitle("Drisya")).toBe("Drisya");
});
