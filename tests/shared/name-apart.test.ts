import { expect, it } from "vitest";
import { phrases } from "@/shared/phrases/en";
import { nameApart } from "@/shared/phrases/name-apart";

it("adds a full name or a relation only when two people share a name", () => {
  const people = [
    { name: "Paati", fullName: "Akhila", relation: "grandmother" },
    { name: "Paati", fullName: null, relation: "grandmother" },
    { name: "Appa", fullName: "Suresh", relation: "father" },
  ];

  expect(nameApart(people, phrases)).toEqual(["Paati (Akhila)", "Paati (Grandmother)", "Appa"]);
});
