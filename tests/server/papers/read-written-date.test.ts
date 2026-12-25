import { expect, test } from "vitest";
import { readWrittenDate } from "@/server/papers/read-written-date";

test.each([
  ["03/10/2026", "2026-10-03"],
  ["19 Aug 2026", "2026-08-19"],
  ["16-11-2026", "2026-11-16"],
  ["8/9/26", "2026-09-08"],
  ["Next visit: 29 December 2026", "2026-12-29"],
  ["29/02/2028", "2028-02-29"],
])("reads %s day first", (written, expected) => {
  expect(readWrittenDate(written)).toBe(expected);
});

test.each([
  "31/02/2026",
  "29/02/2026",
  "12/25/2026",
  "0/5/2026",
  "19 Abc 2026",
  "after 10 days",
  "10/2026",
  "2026-12-29",
  "03/10/2026 or 04/10/2026",
  "",
  null,
  undefined,
])("leaves %s empty for a person", (written) => {
  expect(readWrittenDate(written)).toBeNull();
});
