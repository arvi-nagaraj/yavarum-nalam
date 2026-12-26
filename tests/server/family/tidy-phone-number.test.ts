import { expect, it } from "vitest";
import { tidyPhoneNumber } from "@/server/family/tidy-phone-number";

it.each([
  ["90000 00001", "+919000000001"],
  ["09000000001", "+919000000001"],
  ["+91 90000-00001", "+919000000001"],
  ["+1 (555) 010-0000", "+15550100000"],
  ["12345", null],
  ["9000000001234", null],
  ["my number", null],
])("%s becomes %s", (typed, expected) => expect(tidyPhoneNumber(typed)).toBe(expected));
