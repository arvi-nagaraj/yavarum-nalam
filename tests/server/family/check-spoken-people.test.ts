import { describe, expect, it } from "vitest";
import { checkSpokenPeople } from "@/server/family/read-spoken-family";
import { spokenFamilySchema, type SpokenPerson } from "@/server/sarvam/request-family";

function createPerson(person: Partial<SpokenPerson>): SpokenPerson {
  return { homeWord: null, ownName: null, relation: null, ...person };
}

describe("people Sarvam found in what was said", () => {
  it("keep the word used at home and their own name", () => {
    const text = "My father Mohan, we call him Appa. My grandmother, Paati.";
    const father = createPerson({ homeWord: "Appa", ownName: "Mohan", relation: "father" });
    const grandmother = createPerson({ homeWord: "Paati", relation: "grandmother" });

    expect(
      checkSpokenPeople(
        text,
        [
          { exactWords: "my father Mohan, we call him Appa", people: [father] },
          { exactWords: "My grandmother, Paati.", people: [grandmother] },
        ],
        ["Priya"],
      ),
    ).toEqual([
      { name: "Appa", fullName: "Mohan", relation: "father" },
      { name: "Paati", fullName: "", relation: "grandmother" },
    ]);
  });

  it("are all kept when one phrase names several", () => {
    const exactWords = "குழந்தைங்க பேர் Kiran and Divya";
    const people = ["Kiran", "Divya"].map((ownName) => createPerson({ ownName }));

    expect(checkSpokenPeople(exactWords, [{ exactWords, people }], [])).toEqual([
      { name: "Kiran", fullName: "", relation: null },
      { name: "Divya", fullName: "", relation: null },
    ]);
  });

  it("are kept when one word was copied wrongly", () => {
    const people = [createPerson({ homeWord: "Ajji", relation: "grandmother" })];
    const phrase = { exactWords: "ಅಜ್ಜ, ಅಜಿ, ನನ್ನ ತಂಗಿ", people };

    expect(checkSpokenPeople("ಅಜ್ಜ, ಅಜ್ಜಿ, ನನ್ನ ತಂಗಿ ಪೂಜಾ", [phrase], [])).toHaveLength(1);
  });

  it("are dropped when nobody said that", () => {
    const people = [createPerson({ ownName: "Ravi" })];
    const invented = { exactWords: "my uncle Ravi", people };
    const empty = { exactWords: "…", people };

    expect(checkSpokenPeople("My father, Appa.", [invented, empty], [])).toEqual([]);
  });

  it("are listed once, and never repeat someone in the family", () => {
    const people = ["Appa", "appa", "Priya"].map((homeWord) => createPerson({ homeWord }));
    const phrase = { exactWords: "Appa, appa and Priya", people };

    expect(checkSpokenPeople("Appa, appa and Priya", [phrase], ["Priya"])).toEqual([
      { name: "Appa", fullName: "", relation: null },
    ]);
  });

  it("are not called by a relation, or by the word null", () => {
    const wife = createPerson({ homeWord: "Wife", ownName: "Latha", relation: "wife" });
    const son = createPerson({ homeWord: "null", ownName: "null", relation: "son" });
    const text = "my wife Latha and my son";

    expect(checkSpokenPeople(text, [{ exactWords: text, people: [wife, son] }], [])).toEqual([
      { name: "Latha", fullName: "", relation: "wife" },
      { name: "", fullName: "", relation: "son" },
    ]);
  });

  it("are asked for again when a phrase has nobody in it", () => {
    const reply = { phrases: [{ exactWords: "my children", people: [] }] };

    expect(spokenFamilySchema.safeParse(reply).success).toBe(false);
  });
});
