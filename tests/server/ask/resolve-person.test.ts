import { describe, expect, it } from "vitest";
import { resolvePerson } from "@/server/ask/resolve-person";
import adviceQuestions from "@/tests/data/advice-questions.json";
import family from "@/server/sample-family/family.json";
import questions from "@/tests/data/questions.json";
import type { Person } from "@/server/db/types";

const people: Person[] = family.people;
const [priya, arjun, appa, paati] = people;

function findName(text: string, speaker = arjun, previousPerson: string | null = null) {
  return resolvePerson(text, { speaker, people, previousPerson }).person?.name ?? null;
}

describe("resolvePerson", () => {
  it.each([
    "பாட்டிக்கு என்ன மாத்திரை?",
    "பாட்டியோட BP",
    "பாட்டிகிட்ட பேசினேன்",
    "பாட்டியும் வந்தாங்க",
    "Paati-க்கு காய்ச்சல்",
    "paatikku fever",
    "Paati's tablets",
    "அகிலாவுக்கு என்ன மாத்திரை?",
    "அகிலாவோட report",
    "What does Akhila take?",
  ])("finds Paati in: %s", (text) => {
    expect(findName(text)).toBe("Paati");
  });

  it.each([
    ["பிரியாவுக்கு காய்ச்சல்", "Priya"],
    ["அர்ஜுனுக்கு இருமல்", "Arjun"],
    ["ரமேஷோட மாத்திரை", "Appa"],
    ["அப்பாவுக்கு sugar", "Appa"],
  ])("finds the person in: %s", (text, name) => {
    expect(findName(text)).toBe(name);
  });

  it.each(["அம்மா", "அம்மாவோட", "அம்மாவுக்கு", "Amma", "ammavukku"])(
    "%s is Paati only for someone who calls her that",
    (word) => {
      expect(findName(`${word} மாத்திரை`, appa)).toBe("Paati");
      expect(findName(`${word} மாத்திரை`, priya)).toBeNull();
      expect(findName(`${word} மாத்திரை`, priya, "Paati")).toBeNull();
    },
  );

  it.each(["அவங்க என்ன சாப்பிடறாங்க?", "அவருக்கு என்ன மாத்திரை?", "What does she take?"])(
    "uses the previous person, or asks: %s",
    (text) => {
      expect(findName(text, arjun, "Paati")).toBe("Paati");
      expect(findName(text)).toBeNull();
    },
  );

  it("knows a pet name only from the person who uses it", () => {
    const speaker = { ...priya, callsThem: { Arjun: "Kutti" } };

    expect(findName("குட்டிக்கு காய்ச்சல்", speaker)).toBe("Arjun");
    expect(findName("குட்டிக்கு காய்ச்சல்", appa)).toBeNull();
  });

  it.each(["that", "date", "again", "data"])("does not take %s for a family word", (word) => {
    expect(findName(`What does Paati take, ${word}?`)).toBe("Paati");
  });

  it.each([
    ["Dad", "What does Dad take?"],
    ["Dad", "What does my father take?"],
    ["Patti", "What does paati take?"],
    ["அப்பா", "What does Appa take?"],
  ])("knows the speaker's own word %s in: %s", (word, text) => {
    const speaker = { ...arjun, callsThem: { Appa: word } };
    const others = people.filter((person) => person !== paati);

    expect(resolvePerson(text, { speaker, people: others }).person).toBe(appa);
  });

  describe("relations", () => {
    const mother = { name: "Lakshmi", fullName: "Lakshmi S", role: "member" };
    const son = { name: "Karthik", fullName: "Karthik S", role: "admin" };
    const other = { name: "Vikram", fullName: "Vikram S", role: "member" };
    const find = (text: string, speaker: Person, others: Person[]) =>
      resolvePerson(text, { speaker, people: [speaker, ...others] }).person?.name ?? null;

    it.each(["Mom is fine", "My mother is fine", "Amma is fine", "அம்மாவுக்கு காய்ச்சல்"])(
      "finds the speaker's mother in: %s",
      (text) => {
        expect(find(text, { ...son, relations: { Lakshmi: "mother" } }, [mother])).toBe("Lakshmi");
        expect(find(text, mother, [son])).toBeNull();
      },
    );

    it.each(["My son is fine", "மகன் நல்லா இருக்கான்", "மகனுக்கு காய்ச்சல்"])(
      "finds the speaker's son in: %s",
      (text) => {
        for (const relation of ["son", "child"]) {
          expect(find(text, { ...mother, relations: { Karthik: relation } }, [son])).toBe(
            "Karthik",
          );
        }
      },
    );

    it("asks which son when there are two", () => {
      const speaker = { ...mother, relations: { Karthik: "son", Vikram: "son" } };
      expect(find("My son is fine", speaker, [son, other])).toBeNull();
    });

    it("does not take a mother-in-law for the mother", () => {
      const speaker = { ...son, relations: { Lakshmi: "mother" } };
      expect(find("My mother-in-law is fine", speaker, [mother])).toBeNull();
      expect(find("My mother in law is fine", speaker, [mother])).toBeNull();
    });

    it("asks when Mom is the family's name for someone else's mother", () => {
      const mom = { ...mother, name: "Mom" };
      const grandchild = { ...other, relations: { Mom: "grandmother" } };

      expect(find("What does Mom take?", grandchild, [mom])).toBeNull();
      expect(find("What does Grandma take?", grandchild, [mom])).toBe("Mom");
    });
  });

  it("does not match an initial", () => {
    const family = [arjun, { ...appa, fullName: "A Kumar" }, { ...paati, fullName: "R. Akhila" }];
    const find = (text: string) => resolvePerson(text, { speaker: arjun, people: family }).person;

    expect(find("Give me a list of the medicines")).toBeNull();
    expect(find("What does Akhila take?")?.name).toBe("Paati");
  });

  it("keeps a family word that follows the word doctor", () => {
    expect(findName("doctor Paati-க்கு என்ன மாத்திரை குடுத்தாங்க?")).toBe("Paati");
  });

  it("a name wins over the previous person", () => {
    expect(findName("பாட்டி? அவங்க எப்படி இருக்காங்க?", arjun, "Appa")).toBe("Paati");
  });

  it("asks when nobody is named, even after an earlier question", () => {
    expect(findName("என்ன மாத்திரை?", arjun, "Paati")).toBeNull();
  });

  it("offers only the two who were named", () => {
    const { person, choices } = resolvePerson("பாட்டிக்கும் அப்பாவுக்கும் sugar", {
      speaker: arjun,
      people,
    });

    expect(person).toBeNull();
    expect(choices).toEqual([appa, paati]);
  });

  it.each([
    "பாதி மாத்திரை போதுமா?",
    "பத்து மணிக்கு",
    "அதுக்கு பதிலா வேற",
    "பிரியாணி சாப்பிடலாமா?",
    "Dr. Ramesh சொன்னாங்க",
    "டாக்டர் ரமேஷ் சொன்னாங்க",
  ])("does not take another word for a name: %s", (text) => {
    expect(findName(text)).toBeNull();
  });

  it.each([...questions, ...adviceQuestions])("is right for $id", (question) => {
    const speaker = people.find((person) => person.name === question.speaker) ?? arjun;
    expect(findName(question.text, speaker, question.previousPerson)).toBe(
      question.expected.person,
    );
  });
});
