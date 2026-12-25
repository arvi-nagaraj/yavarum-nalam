import { expect, test } from "vitest";
import { readTimes } from "@/server/papers/read-times";
import papers from "@/tests/data/papers.json";

test.each(["OD", "o.d.", "once a day", "Once daily"])("never assumes morning for %s", (written) => {
  expect(readTimes(written)).toEqual({ times: [], needsCheck: true });
});

test.each([
  ["OD, morning", ["morning"]],
  ["once a day at night", ["night"]],
  ["1-0-1", ["morning", "night"]],
  ["1-1-1-1", ["morning", "noon", "evening", "night"]],
])("reads %s", (written, times) => {
  expect(readTimes(written)).toEqual({ times, needsCheck: false });
});

test.each(["OD, morning and night", "2-0-1", "0-0-0", "once a week", "1 o.d.", "", null])(
  "leaves %s for a person",
  (written) => {
    expect(readTimes(written)).toEqual({ times: [], needsCheck: true });
  },
);

test("gives the correct answer for every medicine in the test papers", () => {
  for (const paper of papers) {
    for (const { timesWritten, times, needsCheck } of paper.expected.medicines ?? []) {
      expect(readTimes(timesWritten), timesWritten).toEqual({ times, needsCheck });
    }
  }
});
