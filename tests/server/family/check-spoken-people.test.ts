import { describe, expect, it } from "vitest";
import { checkSpokenPeople } from "@/server/family/read-spoken-family";

describe("people Sarvam found in what was said", () => {
  it("are kept when the words were really said", () => {
    const text = "My father, we call him Appa. My grandmother, Paati.";

    expect(
      checkSpokenPeople(
        text,
        [
          { exactWords: "my father, we call him Appa", name: "Appa", relation: "father" },
          { exactWords: "My grandmother, Paati.", name: "Paati", relation: "grandmother" },
        ],
        ["Priya"],
      ),
    ).toEqual([
      { name: "Appa", relation: "father" },
      { name: "Paati", relation: "grandmother" },
    ]);
  });

  it("are dropped when nobody said that", () => {
    const invented = { exactWords: "my uncle Ravi", name: "Ravi", relation: null };
    const empty = { exactWords: "…", name: "Ravi", relation: null };

    expect(checkSpokenPeople("My father, Appa.", [invented, empty], [])).toEqual([]);
  });

  it("lose a name that wasn't said, but stay on the list", () => {
    const person = { exactWords: "my brother", name: "Arjun", relation: "brother" as const };

    expect(checkSpokenPeople("And my brother.", [person], [])).toEqual([
      { name: "", relation: "brother" },
    ]);
  });

  it.each([
    ["எங்க அப்பா, அப்புறம் பாட்டி", "அப்பா", "Appa"],
    ["என் தங்கச்சி மீனா", "என் தங்கச்சி மீனா", "Meena"],
    ["என் அண்ணன் அர்ஜுன்", "அண்ணன் அர்ஜுன்", "Arjun"],
    ["பாட்டியோட பேரு லட்சுமி", "பாட்டியோட பேரு லட்சுமி", "Lakshmi"],
    ["என் மகன் கார்த்திக்", "என் மகன் கார்த்திக்", "Karthik"],
    ["தாத்தா பேரு கிருஷ்ணன்", "தாத்தா பேரு கிருஷ்ணன்", "Krishnan"],
    ["என் மனைவி பிரியா", "என் மனைவி பிரியா", "Priya"],
  ])("can be written in English letters after Tamil: %s", (text, exactWords, name) => {
    expect(checkSpokenPeople(text, [{ exactWords, name, relation: null }], [])).toEqual([
      { name, relation: null },
    ]);
  });

  it("are listed once, and never repeat someone in the family", () => {
    const people = ["Appa", "appa", "Priya"].map((name) => ({
      exactWords: name,
      name,
      relation: null,
    }));

    expect(checkSpokenPeople("Appa, appa and Priya", people, ["Priya"])).toEqual([
      { name: "Appa", relation: null },
    ]);
  });

  it("treat the word null as no name", () => {
    const person = { exactWords: "my son", name: "null", relation: "son" as const };

    expect(checkSpokenPeople("my son", [person], [])).toEqual([{ name: "", relation: "son" }]);
  });
});
