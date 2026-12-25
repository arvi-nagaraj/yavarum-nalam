import { describe, expect, it } from "vitest";
import { findPeople } from "@/server/ask/find-person";
import family from "@/tests/data/family.json";
import type { Person } from "@/server/db/sample-records";

const people: Person[] = family.people;
const [priya, , appa, paati] = people;

describe("findPeople", () => {
  it("uses the speaker's own word, the home name and the full name", () => {
    expect(findPeople("Amma", appa, people)).toEqual([paati]);
    expect(findPeople("paati", priya, people)).toEqual([paati]);
    expect(findPeople("Akhila", priya, people)).toEqual([paati]);
  });

  it("does not borrow another person's word", () => {
    expect(findPeople("Amma", priya, people)).toEqual([]);
  });

  it("returns everyone when two fit", () => {
    const namesake = { ...paati, name: "Athai" };
    expect(findPeople("Akhila", priya, [...people, namesake])).toHaveLength(2);
  });
});
