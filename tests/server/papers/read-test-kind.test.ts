import { expect, it } from "vitest";
import { readTestKind } from "@/server/papers/read-test-kind";

it.each([
  ["Fasting blood sugar", "sugar_fasting"],
  ["FBS", "sugar_fasting"],
  ["Glucose - Fasting", "sugar_fasting"],
  ["Blood sugar after food", "sugar_after_food"],
  ["Glucose, Post Prandial", "sugar_after_food"],
  ["PPBS", "sugar_after_food"],
  ["Random blood sugar", "sugar_random"],
  ["HbA1c", "hba1c"],
  ["Glycated haemoglobin", "hba1c"],
  ["Blood sugar", ""],
  ["Glucose fasting and post prandial", ""],
  ["Urine sugar", "lab"],
  ["Estimated average glucose", "lab"],
  ["Haemoglobin", "lab"],
  ["Total cholesterol", "lab"],
])("%s is %j", (test, kind) => expect(readTestKind(test)).toBe(kind));
