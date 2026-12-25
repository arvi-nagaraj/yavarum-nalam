import { expect, test } from "vitest";
import { findDoctorName, findLanguage } from "@/server/ask/find-doctor-or-language";

test.each([
  ["Dr. Kumar-கிட்ட எப்போ போகணும்?", "Dr. Kumar"],
  ["Dr Meena-கிட்ட appointment", "Dr. Meena"],
  ["டாக்டர் குமார்கிட்ட போகணும்", "Dr. Kumar"],
  ["டாக்டர் யாரு?", null],
  ["அடுத்த doctor appointment எப்போ?", null],
])("finds the doctor in: %s", (text, doctor) => {
  expect(findDoctorName(text, ["Dr. Kumar", "Dr. Farida"])).toBe(doctor);
});

test.each([
  ["இனிமே தமிழ்லயே பேசு.", "ta"],
  ["Speak in Kannada", "kn"],
  ["ஹிந்தில பேசு", "hi"],
  ["हिंदी में बोलो", "hi"],
  ["English please", "en"],
  ["இந்தியா எங்க இருக்கு?", null],
  ["Tamil or Hindi?", null],
  ["வேற மொழில பேசு", null],
])("finds the language in: %s", (text, language) => {
  expect(findLanguage(text)).toBe(language);
});
