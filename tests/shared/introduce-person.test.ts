import { expect, it } from "vitest";
import { phrases } from "@/shared/phrases/en";
import { introducePerson } from "@/shared/phrases/introduce-person";

const paati = { name: "Paati", fullName: "Akhila R", relation: "grandmother" };

it("gives the full name, then what the viewer calls them and the relation", () => {
  expect(introducePerson(paati, false, phrases)).toEqual({
    title: "Akhila R",
    line: "Paati, your grandmother",
  });
});

it("says each name once when there is no full name, or it is the same", () => {
  const expected = { title: "Paati", line: "Your grandmother" };

  expect(introducePerson({ ...paati, fullName: null }, false, phrases)).toEqual(expected);
  expect(introducePerson({ ...paati, fullName: "Paati" }, false, phrases)).toEqual(expected);
});

it("never guesses a relation", () => {
  const listed = { ...phrases, relations: { ...phrases.relations, grandmother: "दादी / नानी" } };

  expect(introducePerson({ ...paati, relation: "child" }, false, phrases).line).toBe("Paati");
  expect(introducePerson({ ...paati, relation: null }, false, phrases).line).toBe("Paati");
  expect(introducePerson(paati, false, listed).line).toBe("Paati");
  expect(introducePerson({ ...paati, relation: null }, true, phrases).line).toBe("You");
});
