import { expect, test } from "vitest";
import { findClearReadings } from "@/server/recaps/find-clear-readings";

test.each([
  ["அவங்களுக்கு BP 124/78 இருக்கு", "bp", 124, 78],
  ["her blood pressure was 118 over 76", "bp", 118, 76],
  ["BP 1350/85", "bp", 1350, 85],
  ["fasting sugar 104 வந்துச்சு", "sugar_fasting", 104, null],
  ["sugar 104 fasting", "sugar_fasting", 104, null],
  ["சாப்பிட்ட பிறகு sugar 171", "sugar_after_food", 171, null],
  ["சர்க்கரை 156 இருந்துச்சு", "sugar_random", 156, null],
  ["HbA1c 7.1 வந்திருக்கு", "hba1c", 7.1, null],
  ["her weight is 63.5 kg", "weight", 63.5, null],
])("finds the reading in: %s", (text, kind, value, value2) => {
  expect(findClearReadings(text)).toMatchObject([{ kind, value, value2 }]);
});

test("keeps two sugar tests apart", () => {
  expect(findClearReadings("Fasting sugar 104, after food sugar 171")).toMatchObject([
    { kind: "sugar_fasting", value: 104 },
    { kind: "sugar_after_food", value: 171 },
  ]);
});

test.each([
  "sugar tablet 500 mg சாப்பிட்டாங்க",
  "sugar 10 மணிக்கு பாத்தாங்க",
  "sugar 15 நாள் கழிச்சு பாக்கணும்",
  "BP மாத்திரை சாப்பிட்டாங்க",
  "BP பாத்தாங்க. 12/12 அன்னைக்கு வர்றாங்க",
  "sugar normal",
  "weight 10 நாளா குறையுது",
  "HbA1c done again in 3 months",
  "Repeat HbA1c on 5 December",
  "sugar test is on 12 December",
  "sugar test on 12th",
  "sugar for 15 minutes",
  "sugar 20 units",
  "sugar 12.5",
  "lost weight, about 5 kg",
  "her weight is down by 3 kg",
  "எடை 5 கிலோ குறைஞ்சிருக்கு",
])("finds no reading in: %s", (text) => {
  expect(findClearReadings(text)).toEqual([]);
});
