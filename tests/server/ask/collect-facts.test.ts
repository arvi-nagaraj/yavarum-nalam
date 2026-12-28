import { expect, it } from "vitest";
import { keepChosen, listNeededMedicines } from "@/server/ask/collect-facts";
import type { PersonFacts } from "@/server/sarvam/request-answer";
import type { Choice } from "@/server/sarvam/request-choice";

function createMedicine(id: string, name: string, taken: string[]) {
  return {
    id,
    name,
    for: null,
    taken,
    doctor: "Dr. Kumar",
    prescribed_on: "15 December",
    has_caution: false,
  };
}

const paati: PersonFacts = {
  id: "P1",
  name: "Paati",
  relation_to_asker: null,
  is_asker: false,
  last_call: null,
  notes: [],
  medicines: [
    createMedicine("M1", "Amlodipine", ["morning"]),
    createMedicine("M2", "Metformin", ["morning"]),
    createMedicine("M3", "Metformin", ["night"]),
    // As from "2-0-2", which our code can't turn into times.
    createMedicine("M4", "Calcium", []),
  ],
  tests: [],
};
const everything: Choice = {
  wants: "",
  kind: "medicines",
  time_of_day: null,
  asked_by_name: null,
  show: [],
};
const listIds = (choice: Partial<Choice>) =>
  keepChosen([paati], { ...everything, ...choice }).flatMap(({ medicines }) =>
    medicines.map(({ id }) => id),
  );

it("keeps a medicine with no clear time when a time is asked about", () => {
  expect(listIds({ time_of_day: "night" })).toEqual(["M3", "M4"]);
});

it("shows every medicine when none is taken then, never an empty list", () => {
  const medicines = [paati.medicines[0]];
  const [person] = keepChosen([{ ...paati, medicines }], { ...everything, time_of_day: "noon" });

  expect(person.medicines).toEqual(medicines);
});

it("keeps a medicine asked for by name, whatever time is asked about", () => {
  expect(listIds({ time_of_day: "night", asked_by_name: "Amlodipine", show: ["M1"] })).toEqual([
    "M1",
  ]);
});

it("brings the other dose of the same medicine, and the answer must name both", () => {
  const choice = { ...everything, asked_by_name: "Metformin", show: ["M2"] };
  const people = keepChosen([paati], choice);

  expect(listNeededMedicines(choice, people)).toEqual(["M2", "M3"]);
});
