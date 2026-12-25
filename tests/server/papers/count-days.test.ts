import { expect, test } from "vitest";
import { countDays } from "@/server/papers/count-days";

test.each([
  ["60 days", 60],
  ["for 60 days", 60],
  ["x 5 days", 5],
  ["1 day", 1],
  ["8 weeks", 56],
])("counts %s", (written, expected) => {
  expect(countDays(written)).toBe(expected);
});

test.each(["5-7 days", "every 3 days", "5 days a week", "1 month", "30", "as needed", "", null])(
  "leaves %s for a person",
  (written) => {
    expect(countDays(written)).toBeNull();
  },
);
