import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/server/api-error";
import { answerQuestion } from "@/server/ask/answer-question";
import { getFamilyPeople } from "@/server/sample-family/sample-records";
import { requestIntent } from "@/server/sarvam/request-intent";
import { phrases } from "@/shared/phrases/en";
import family from "@/server/sample-family/family.json";
import { createFakeIntent } from "@/tests/fakes/fake-intent.mjs";
import adviceQuestions from "@/tests/data/advice-questions.json";
import questions from "@/tests/data/questions.json";

// The fake Sarvam answers, unless a test gives its own reply.
vi.mock("@/server/sarvam/request-intent", { spy: true });
vi.mock("@/server/sample-family/sample-records", { spy: true });

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(family.today), toFake: ["Date"] });
  vi.mocked(requestIntent).mockImplementation(async ({ text }) => createFakeIntent(text));
});

afterEach(() => {
  vi.useRealTimers();
  vi.mocked(requestIntent).mockReset();
  vi.mocked(getFamilyPeople).mockReset();
});

function setSarvamReply(reply: object | string) {
  const text =
    typeof reply === "string" ? reply : JSON.stringify({ period: null, sure: true, ...reply });
  vi.mocked(requestIntent).mockResolvedValue(text);
}

async function getMedicineNames(question: string) {
  const answer = await answerQuestion(question);
  return answer.kind === "medicines" ? answer.medicines.map((medicine) => medicine.name) : [];
}

describe("medicines", () => {
  it("lists every current medicine with its time and caution", async () => {
    const answer = await answerQuestion("The doctor wants to know what Paati takes.");

    expect(answer).toMatchObject({
      medicines: [
        { name: "Amlodipine 5 mg", when: "Morning, after breakfast", caution: null },
        { name: "Paracetamol 650 mg", when: "Morning and night, after food", caution: null },
        {
          name: "Atorvastatin 10 mg",
          when: "Night, after dinner",
          caution: "Not on the latest prescription. Ask Dr. Kumar.",
        },
      ],
      sources: ["Dr. Kumar, 12 December", "Dr. Kumar, 3 October"],
    });
  });

  it("filters by confirmed purpose and by time", async () => {
    expect(await getMedicineNames("What does Paati take for her knee?")).toEqual([
      "Paracetamol 650 mg",
    ]);
    expect(await getMedicineNames("What tablet does Paati take at night?")).toEqual([
      "Paracetamol 650 mg",
      "Atorvastatin 10 mg",
    ]);
  });

  it("shows everything, and says so, when the topic matches nothing", async () => {
    setSarvamReply({ type: "ask_medicines", person: "Paati", topic: "blood pressure" });
    const answer = await answerQuestion("What does Paati take for blood pressure?");

    expect(answer).toMatchObject({
      title: phrases.answers.noMatchTitle("Paati", "blood pressure"),
      medicines: { length: 3 },
    });
  });

  it("never guesses when nothing is recorded", async () => {
    const answer = await answerQuestion("What tablets does Appa take?");
    expect(answer.title).toBe(phrases.answers.nothingTitle);
  });

  it("asks who when two people fit", async () => {
    const people = await getFamilyPeople();
    vi.mocked(getFamilyPeople).mockResolvedValue([...people, ...people]);
    const answer = await answerQuestion("What tablets does Paati take?");
    expect(answer.title).toBe(phrases.answers.whoTitle);
  });

  it("asks who when the name fits nobody", async () => {
    setSarvamReply({ type: "ask_medicines", person: "Amma", topic: null });
    const answer = await answerQuestion("What tablets does Amma take?");
    expect(answer.title).toBe(phrases.answers.whoTitle);
  });
});

describe("intent check", () => {
  it.each(["not JSON", { type: "stop_medicine", person: null, topic: null }])(
    "tries a bad reply once more, then says it cannot answer: %j",
    async (reply) => {
      setSarvamReply(reply);
      const answer = await answerQuestion("What tablets does Paati take?");

      expect(answer.title).toBe(phrases.answers.unknownTitle);
      expect(requestIntent).toHaveBeenCalledTimes(2);
    },
  );
});

describe("advice", () => {
  it("gives the fixed reply when Sarvam calls it advice", async () => {
    setSarvamReply({ type: "ask_advice", person: "Paati", topic: null });
    const answer = await answerQuestion("Does Paati need the big one?");
    expect(answer.title).toBe(phrases.answers.adviceTitle);
  });

  it.each(adviceQuestions)("gives the fixed reply to $id", async ({ text, english }) => {
    for (const question of [text, english]) {
      expect((await answerQuestion(question)).title).toBe(phrases.answers.adviceTitle);
    }
  });
});

describe("emergency", () => {
  it.each(questions)("matches only real emergencies: $id", async ({ text, english, expected }) => {
    for (const question of [text, english]) {
      const { title } = await answerQuestion(question);
      expect(title === phrases.answers.emergencyTitle).toBe(expected.type === "ask_emergency");
    }
  });

  it.each([
    "Paati has chest pains",
    "Paati passed out",
    "She is not waking up",
    "She won't wake up",
    "He stopped breathing",
    "She isn’t breathing",
    "There is no pulse",
    "Paati keezha vizhundhutaanga",
    "दादी गिर गईं",
    "ಅಜ್ಜಿ ಬಿದ್ದರು",
    "Paati had a fall",
    "He has trouble breathing",
    "பாட்டிக்கு மயக்கமா இருக்கு",
    "பாட்டி விழுந்தாங்க",
    "அப்பாவுக்கு மாரடைப்பு",
  ])("shows the numbers even when Sarvam misses it: %s", async (question) => {
    setSarvamReply({ type: "unknown", person: null, topic: null });
    expect(await answerQuestion(question)).toMatchObject({
      phoneNumbers: [{ phoneNumber: "112" }, { phoneNumber: "108" }],
    });
    expect(requestIntent).toHaveBeenCalled();
  });

  it("shows the numbers when Sarvam is down, but only for emergency words", async () => {
    vi.mocked(requestIntent).mockRejectedValue(new ApiError("ai_unavailable"));
    const answer = await answerQuestion("Paati fell down");

    expect(answer.title).toBe(phrases.answers.emergencyTitle);
    await expect(answerQuestion("What does Paati take?")).rejects.toThrow(ApiError);
  });

  it("still answers an ordinary question that mentions a fall", async () => {
    setSarvamReply({ type: "ask_medicines", person: "Paati", topic: null });
    const answer = await answerQuestion("Paati fell last month, which tablets does she take?");
    expect(answer.kind).toBe("medicines");
  });

  it("does not take blood pressure for bleeding", async () => {
    const answer = await answerQuestion("பாட்டிக்கு ரத்த அழுத்தம் மாத்திரை என்ன?");
    expect(answer.title).not.toBe(phrases.answers.emergencyTitle);
  });

  it("shows the numbers when only Sarvam sees the emergency", async () => {
    setSarvamReply({ type: "ask_emergency", person: "Paati", topic: null });
    const answer = await answerQuestion("Paati looks very bad, who do I ring?");
    expect(answer.title).toBe(phrases.answers.emergencyTitle);
  });
});
