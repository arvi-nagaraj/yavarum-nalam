import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/server/api-error";
import { answerQuestion } from "@/server/ask/answer-question";
import { UNKNOWN_INTENT } from "@/server/ask/read-intent";
import { requireFamily } from "@/server/family/get-family";
import { getReadings } from "@/server/health/get-readings";
import { getMedicines } from "@/server/medicines/get-medicines";
import { requestIntent } from "@/server/sarvam/request-intent";
import { phrases } from "@/shared/phrases/en";
import family from "@/server/sample-family/family.json";
import { createFakeIntent } from "@/tests/fakes/fake-intent.mjs";
import adviceQuestions from "@/tests/data/advice-questions.json";
import questions from "@/tests/data/questions.json";
import { createFamily, createMedicines, createReadings } from "@/tests/server/ask/family-records";

// The fake Sarvam answers, unless a test gives its own reply.
vi.mock("@/server/sarvam/request-intent", { spy: true });
vi.mock("@/server/family/get-family");
vi.mock("@/server/health/get-readings");
vi.mock("@/server/medicines/get-medicines");
vi.mock("@/server/ai-runs/track-ai-run", () => ({
  trackAiRun: (run: object, work: () => unknown) => work(),
}));

const PAATI = createFamily().people[3].id;
const [amlodipine, paracetamol, atorvastatin] = createMedicines(PAATI).map(({ id }) => id);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(family.today), toFake: ["Date"] });
  vi.mocked(requireFamily).mockResolvedValue(createFamily());
  vi.mocked(getMedicines).mockImplementation(async (personId) => createMedicines(personId));
  vi.mocked(getReadings).mockImplementation(async (personId) => createReadings(personId));
  vi.mocked(requestIntent).mockImplementation(async ({ text, items, shownItems }) =>
    createFakeIntent(text, {
      saved_items: items.map(({ label, ...item }) => ({ id: label, ...item })),
      last_answer_items: shownItems.map(({ label, name }) => ({ id: label, name })),
    }),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.mocked(requestIntent).mockReset();
});

function setSarvamReply(reply: object | string) {
  const text =
    typeof reply === "string" ? reply : JSON.stringify({ ...UNKNOWN_INTENT, sure: true, ...reply });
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
        { name: "Amlodipine 5 mg", answerLine: "Morning, after food. For BP.", caution: null },
        {
          name: "Paracetamol 650 mg",
          answerLine: "Morning and night, after food. For knee.",
          caution: null,
        },
        {
          name: "Atorvastatin 10 mg",
          answerLine: "Night, after food",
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

  it("shows what Sarvam picked, and ignores labels that were never sent", async () => {
    setSarvamReply({ type: "ask_medicines", topic: "pain", scope: "some", items: ["M2", "M99"] });
    expect(await getMedicineNames("What does Paati take for pain?")).toEqual([
      "Paracetamol 650 mg",
    ]);
  });

  it("shows everything, and says so, when nothing saved fits", async () => {
    setSarvamReply({ type: "ask_medicines", topic: "asthma", scope: "missing" });
    const answer = await answerQuestion("What does Paati take for asthma?");

    expect(answer).toMatchObject({
      title: phrases.answers.noMatchTitle("Paati", "asthma"),
      medicines: { length: 3 },
    });
  });

  it("never shows one person's medicine for another", async () => {
    setSarvamReply({ type: "ask_medicines", topic: "BP", scope: "some", items: ["M1"] });
    const answer = await answerQuestion("What does Appa take for BP?");
    expect(answer.title).toBe(phrases.answers.nothingTitle);
  });

  it("never guesses when nothing is recorded", async () => {
    const answer = await answerQuestion("What tablets does Appa take?");
    expect(answer.title).toBe(phrases.answers.nothingTitle);
  });

  it("asks who when two people fit", async () => {
    vi.mocked(requireFamily).mockResolvedValue(
      createFamily("Priya", [...family.people, ...family.people]),
    );
    const answer = await answerQuestion("What tablets does Paati take?");
    expect(answer.title).toBe(phrases.answers.whoTitle);
  });

  it("asks who when the name fits nobody", async () => {
    setSarvamReply({ type: "ask_medicines", person: "Amma", topic: null });
    const answer = await answerQuestion("What tablets does Amma take?");
    expect(answer.title).toBe(phrases.answers.whoTitle);
  });
});

describe("who prescribed it", () => {
  it("understands that tablet from the last answer, though nobody is named", async () => {
    const question = "அந்த மாத்திரையை prescribe பண்ண doctor name?";
    const answer = await answerQuestion(question, { personId: PAATI, rowIds: [atorvastatin] });

    expect(answer).toMatchObject({
      medicines: [{ name: "Atorvastatin 10 mg", answerLine: "Dr. Kumar, 3 October" }],
    });
    expect((await answerQuestion(question)).title).toBe(phrases.answers.whoTitle);
  });

  it("uses what was on screen, whatever Sarvam picks, when the question points back", async () => {
    setSarvamReply({ type: "ask_prescriber", points_back: true, scope: "some", items: ["M1"] });
    const previous = { personId: PAATI, rowIds: [atorvastatin] };

    expect(await answerQuestion("Who gave that one?", previous)).toMatchObject({
      medicines: [{ name: "Atorvastatin 10 mg" }],
    });
  });

  it("does not trust a pick that Sarvam also calls missing", async () => {
    const reply = { type: "ask_prescriber", topic: "antibiotic", scope: "missing", items: ["M1"] };
    setSarvamReply(reply);
    expect((await answerQuestion("Who gave Paati the antibiotic?")).kind).toBe("message");
  });

  it("says closest when only the meaning matches", async () => {
    const reply = { type: "ask_prescriber", topic: "cholesterol", scope: "some", items: ["M3"] };
    setSarvamReply(reply);
    expect(await answerQuestion("Who gave Paati the cholesterol tablet?")).toMatchObject({
      title: phrases.answers.closestTitle("cholesterol"),
      medicines: [{ name: "Atorvastatin 10 mg" }],
    });
  });

  it("names no doctor for a medicine that isn't saved", async () => {
    setSarvamReply({ type: "ask_prescriber", topic: "calcium", scope: "missing" });
    const answer = await answerQuestion("Which doctor gave Paati the calcium tablet?", {
      personId: PAATI,
      rowIds: [amlodipine, paracetamol],
    });
    expect(answer).toMatchObject({ kind: "message", title: "I couldn’t find “calcium”" });
  });
});

describe("test results", () => {
  async function getResults(reply: object) {
    setSarvamReply({ type: "ask_readings", ...reply });
    const answer = await answerQuestion("What was Paati's sugar?");
    return answer.kind === "results" ? answer : null;
  }

  it("gives the newest value, its date and the one before", async () => {
    expect(await getResults({ topic: "fasting", scope: "some", items: ["T1"] })).toMatchObject({
      results: [
        {
          result: "Fasting sugar 132 mg/dL",
          source: "14 December, City Lab",
          before: "Before that, 141 mg/dL on 15 September",
        },
      ],
    });
  });

  it("uses the dates that were asked about", async () => {
    const september = { period: "September", from_date: "2026-09-01", to_date: "2026-09-30" };
    expect((await getResults(september))?.results.map(({ result }) => result)).toEqual([
      "Fasting sugar 141 mg/dL",
    ]);

    const june = { period: "June", from_date: "2026-06-01", to_date: "2026-06-30" };
    expect(await getResults(june)).toMatchObject({
      title: phrases.answers.noResultThenTitle("June"),
      results: { length: 2 },
    });
  });

  it("shows everything when the test isn't saved, and ignores a date that isn't one", async () => {
    expect(await getResults({ topic: "BP", scope: "missing" })).toMatchObject({
      title: phrases.answers.noResultMatchTitle("Paati", "BP"),
      results: { length: 2 },
    });
    expect((await getResults({ from_date: "last week" }))?.results).toHaveLength(2);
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
