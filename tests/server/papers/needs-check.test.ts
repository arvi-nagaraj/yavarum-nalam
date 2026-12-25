import { expect, test } from "vitest";
import { needsCheck } from "@/server/papers/needs-check";

test.each([null, undefined, "", " "])("an empty value (%j) needs a check", (value) => {
  expect(needsCheck(value, 1)).toBe(true);
});

test("a confidence below 0.85 needs a check", () => {
  expect(needsCheck("500 mg", 0.84)).toBe(true);
  expect(needsCheck("500 mg", 0.85)).toBe(false);
});
