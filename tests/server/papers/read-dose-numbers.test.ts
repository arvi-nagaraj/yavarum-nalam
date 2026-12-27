import { expect, it } from "vitest";
import { readDoseNumbers } from "@/server/papers/read-dose-numbers";

it.each([
  ["0-1-0", ["noon"]],
  ["1 - 0 - 1", ["morning", "night"]],
  ["1-0-1-1", ["morning", "evening", "night"]],
  ["0-0-0", []],
])("reads %s", (written, times) => {
  expect(readDoseNumbers(written)).toEqual(times);
});

it.each(["2-0-1", "½-0-½", "BD", "1-0-1 SOS", "1-0"])("leaves %s to Sarvam", (written) => {
  expect(readDoseNumbers(written)).toBeNull();
});
