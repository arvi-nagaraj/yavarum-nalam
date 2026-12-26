import { expect, it } from "vitest";
import { findPhoneNumber } from "@/server/doctors/find-phone-number";

it.each([
  ["0452 000 0000", "04520000000"],
  ["Ph: +91 98400 00000", "+919840000000"],
  ["(0452) 000-0000 / 98400 00000", "04520000000"],
  // Too short to call from another city, so the mobile is used.
  ["000 0000, 98400 00000", "9840000000"],
  ["000 0000", null],
  ["ask at the desk", null],
])("reads %s", (written, number) => {
  expect(findPhoneNumber(written)).toBe(number);
});
