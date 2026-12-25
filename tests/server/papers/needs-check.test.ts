import { expect, test } from "vitest";
import { medicineNeedsCheck } from "@/server/papers/needs-check";

const SURE = { name: 1, strength: 1 };

test.each([
  { name: null, strength: "5 mg" },
  { name: "Calcium", strength: null },
  { name: "Calcium", strength: " " },
  { name: "", strength: "5 mg" },
  { strength: "5 mg" },
])("an empty name or strength needs a check at full confidence: %o", (medicine) => {
  expect(medicineNeedsCheck(medicine, SURE)).toBe(true);
});

test("a low confidence needs a check", () => {
  const medicine = { name: "Calcium", strength: "500 mg" };

  expect(medicineNeedsCheck(medicine, { name: 1, strength: 0.84 })).toBe(true);
  expect(medicineNeedsCheck(medicine, { name: 0.84, strength: 1 })).toBe(true);
  expect(medicineNeedsCheck(medicine, { name: 0.85, strength: 0.85 })).toBe(false);
});
