import { describe, expect, it } from "vitest";
import { buildMedicinesAnswer } from "@/server/ask/build-answer";
import { getCurrentMedicines, getFamilyPeople } from "@/server/db/sample-records";
import type { Medicine } from "@/server/db/types";
import { phrases } from "@/shared/phrases/en";
import family from "@/tests/data/family.json";

const people = await getFamilyPeople();
const paati = people.find((person) => person.name === family.records.person) ?? people[0];
const [medicine] = await getCurrentMedicines(paati);

describe("buildMedicinesAnswer", () => {
  it.each<[Medicine["times"], string]>([
    [["evening"], "Evening, after food"],
    [["morning", "noon", "night"], "Morning, noon and night, after food"],
    [["as_needed"], "As needed, after food"],
    [[], phrases.answers.noTime],
  ])("describes %j", (times, when) => {
    const answer = buildMedicinesAnswer("Paati", [{ ...medicine, times }], null);
    expect(answer).toMatchObject({ medicines: [{ when }] });
  });

  it("never matches a purpose nobody has confirmed", () => {
    const unconfirmed = { ...medicine, purpose: "BP", purposeConfirmed: false };
    const answer = buildMedicinesAnswer("Paati", [unconfirmed], "BP");
    expect(answer.title).toBe(phrases.answers.noMatchTitle("Paati", "BP"));
  });
});
