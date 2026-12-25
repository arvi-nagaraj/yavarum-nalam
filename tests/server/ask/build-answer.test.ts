import { describe, expect, it } from "vitest";
import { buildMedicinesAnswer } from "@/server/ask/build-answer";
import { getCurrentMedicines, getFamilyPeople } from "@/server/sample-family/sample-records";
import family from "@/server/sample-family/family.json";
import { phrases } from "@/shared/phrases/en";
import type { Medicine } from "@/server/db/types";

const people = await getFamilyPeople();
const paati = people.find((person) => person.name === family.records.person) ?? people[0];
const medicines = await getCurrentMedicines(paati);
const [medicine] = medicines;
const ANY_TOPIC = { topic: null, period: null };

describe("buildMedicinesAnswer", () => {
  it.each<[Medicine["times"], string]>([
    [["evening"], "Evening, after food"],
    [["morning", "noon", "night"], "Morning, noon and night, after food"],
    [["as_needed"], "As needed, after food"],
    [[], phrases.answers.noTime],
  ])("describes %j", (times, when) => {
    const answer = buildMedicinesAnswer("Paati", [{ ...medicine, times }], ANY_TOPIC);
    expect(answer).toMatchObject({ medicines: [{ when }] });
  });

  it("never matches a purpose nobody has confirmed", () => {
    const unconfirmed = { ...medicine, purpose: "BP", purposeConfirmed: false };
    const answer = buildMedicinesAnswer("Paati", [unconfirmed], { topic: "BP", period: null });
    expect(answer.title).toBe(phrases.answers.noMatchTitle("Paati", "BP"));
  });

  it.each(["BPH", "BP and cholesterol"])(
    "shows everything when %s is not fully matched",
    (topic) => {
      const answer = buildMedicinesAnswer("Paati", medicines, { topic, period: null });

      expect(answer.title).toBe(phrases.answers.noMatchTitle("Paati", topic));
      expect(answer).toMatchObject({ medicines: { length: medicines.length } });
    },
  );

  it("says that it only knows today's medicines when asked about an earlier time", () => {
    const answer = buildMedicinesAnswer("Paati", medicines, { topic: null, period: "October" });
    expect(answer.title).toBe(phrases.answers.medicinesNowTitle("Paati"));
  });

  it.each([
    ["night", phrases.answers.medicinesForTitle("Paati", "night"), 2],
    ["today", phrases.answers.medicinesTitle("Paati"), 3],
  ])("reads the period %s as part of the current list", (period, title, length) => {
    const answer = buildMedicinesAnswer("Paati", medicines, { topic: null, period });
    expect(answer).toMatchObject({ title, medicines: { length } });
  });

  it("shows the year of an old prescription", () => {
    const old = { ...medicine, prescriptionDate: "2023-12-12" };
    const answer = buildMedicinesAnswer("Paati", [old], ANY_TOPIC);
    expect(answer).toMatchObject({ sources: ["Dr. Kumar, 12 December 2023"] });
  });
});
