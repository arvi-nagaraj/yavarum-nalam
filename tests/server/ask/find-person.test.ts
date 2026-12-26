import { expect, it } from "vitest";
import { findPerson } from "@/server/ask/find-person";

const priya = { id: "priya", name: "Priya", fullName: "", role: "admin" };
const appa = { id: "appa", name: "Appa", fullName: "", role: "member" };
const mom = { id: "mom", name: "Amma", fullName: "", role: "member" };
const paati = { id: "paati", name: "Paati", fullName: "", role: "member" };
const nani = { id: "nani", name: "Nani", fullName: "", role: "member" };
const speaker = {
  ...priya,
  relations: { Appa: "father", Amma: "grandmother", Paati: "grandmother", Nani: "child" },
};
const people = [priya, appa, mom, paati, nani];

const nobody = { named_by: "nobody" as const, relation: null, people: [] as string[] };
const find = (asked: Partial<Parameters<typeof findPerson>[0]>, isAboutLastAnswer = false) =>
  findPerson(
    { ...nobody, ...asked },
    { speaker, people, previousPersonId: "paati", isAboutLastAnswer },
  );

it("trusts the relation over the person Sarvam picked", () => {
  expect(find({ named_by: "name", relation: "father", people: ["P1"] }).person).toBe(appa);
});

it("asks when two people fit, or the word fits nobody", () => {
  expect(find({ named_by: "relation", relation: "grandmother" }).choices).toEqual([mom, paati]);
  // Called "Amma" at home, but she is the speaker's grandmother.
  expect(find({ named_by: "relation", relation: "mother", people: ["P3"] }).person).toBeNull();
});

it("uses a pick when the exact relation was never given", () => {
  expect(find({ named_by: "relation", relation: "daughter", people: ["P5"] }).person).toBe(nani);
});

it("goes back to the last person only for she, he, or more about the last answer", () => {
  expect(find({ named_by: "she_or_he", people: ["P2"] }).person).toBe(paati);
  expect(find({}, true).person).toBe(paati);
  expect(find({}).person).toBeNull();
});

it("knows the speaker, and ignores a label that was never sent", () => {
  expect(find({ named_by: "speaker" }).person?.id).toBe("priya");
  expect(find({ named_by: "name", people: ["P9"] }).person).toBeNull();
});
