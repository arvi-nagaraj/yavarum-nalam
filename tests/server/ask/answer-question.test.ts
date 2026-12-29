import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/server/api-error";
import { answerQuestion } from "@/server/ask/answer-question";
import { getCalls } from "@/server/calls/get-calls";
import { getPersonDoctors } from "@/server/doctors/get-person-doctors";
import { requireFamily } from "@/server/family/get-family";
import { getReadingRows } from "@/server/health/get-readings";
import { loadPhrases } from "@/server/language/load-phrases";
import { getRequestPhrases } from "@/server/language/request-language";
import { getMedicines } from "@/server/medicines/get-medicines";
import { requestAnswer } from "@/server/sarvam/request-answer";
import { requestChoice } from "@/server/sarvam/request-choice";
import { getPersonLabel, requestIntent } from "@/server/sarvam/request-intent";
import { requestSpokenTranslation } from "@/server/sarvam/request-spoken-translation";
import family from "@/server/sample-family/family.json";
import { phrases } from "@/shared/phrases/en";
import { fill } from "@/shared/phrases/fill";
import { createFakeAnswer, createFakeChoice } from "@/tests/fakes/fake-answer.mjs";
import { createFakeIntent } from "@/tests/fakes/fake-intent.mjs";
import { createFamily, createMedicines, createReadings } from "@/tests/server/ask/family-records";

// The fake Sarvam answers, unless a test gives its own reply.
vi.mock("@/server/sarvam/request-intent", { spy: true });
vi.mock("@/server/sarvam/request-choice", { spy: true });
vi.mock("@/server/sarvam/request-answer", { spy: true });
vi.mock("@/server/sarvam/request-spoken-translation", { spy: true });
vi.mock("@/server/calls/get-calls");
vi.mock("@/server/access/create-server-supabase", () => ({
  createServerSupabase: async () => ({
    from: () => ({
      select: () => ({ eq: async () => ({ data: [{ phone: null }], error: null }) }),
    }),
  }),
}));
vi.mock("@/server/doctors/get-person-doctors");
vi.mock("@/server/family/get-family");
vi.mock("@/server/language/request-language");
vi.mock("@/server/health/get-readings", { spy: true });
vi.mock("@/server/medicines/get-medicines");
vi.mock("@/server/ai-runs/track-ai-run", () => ({
  trackAiRun: (run: object, work: () => unknown) => work(),
}));

const people = createFamily().people;
const PAATI = people[3].id;
const KUMAR = {
  id: "doctor-1",
  name: "Dr. Kumar",
  specialty: null,
  hospital: null,
  address: null,
  phone: "+914400000000",
};

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(family.today), toFake: ["Date"] });
  vi.mocked(requireFamily).mockResolvedValue(createFamily());
  vi.mocked(getRequestPhrases).mockResolvedValue(phrases);
  vi.mocked(getMedicines).mockResolvedValue(people.flatMap(({ id }) => createMedicines(id)));
  vi.mocked(getReadingRows).mockResolvedValue(
    people.flatMap(({ id }) => createReadings(id).flat()),
  );
  vi.mocked(getPersonDoctors).mockResolvedValue([KUMAR]);
  vi.mocked(getCalls).mockResolvedValue([
    {
      id: "call-1",
      caller_id: people[1].id,
      about_id: PAATI,
      called_on: "2026-12-23",
      note: "Knee hurts on the stairs",
    },
  ]);
  vi.mocked(requestIntent).mockImplementation(async ({ text, people: asked }) =>
    createFakeIntent({
      spoken_text: text,
      family: asked.map(({ id, name }) => ({ id: getPersonLabel(asked, id), name })),
    }),
  );
  vi.mocked(requestChoice).mockImplementation(async (facts) => createFakeChoice(facts));
  vi.mocked(requestAnswer).mockImplementation(async (kind, facts) => createFakeAnswer(facts));
});

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

function choose(kind: string, show: string[]) {
  vi.mocked(requestChoice).mockResolvedValue(
    JSON.stringify({ wants: "", kind, time_of_day: null, asked_by_name: "one medicine", show }),
  );
}

/** Sarvam's own list is short here, as it once was on the live site. */
function chooseEveryMedicineAtNight() {
  vi.mocked(requestChoice).mockResolvedValue(
    JSON.stringify({
      wants: "",
      kind: "medicines",
      time_of_day: "night",
      asked_by_name: null,
      show: ["M3"],
    }),
  );
}

function write(...answers: string[]) {
  for (const answer of answers) {
    vi.mocked(requestAnswer).mockResolvedValueOnce(JSON.stringify({ answer, next_questions: [] }));
  }
}

async function ask(question: string) {
  const answer = await answerQuestion(question);

  if (answer.kind !== "answer") {
    throw new Error(`Got a message instead: ${answer.title}`);
  }

  return answer;
}

describe("a helpful answer", () => {
  it("puts a note and the medicine for it together, with the saved facts below", async () => {
    choose("how_someone_is", ["N1", "M2", "T1"]);
    write("Arjun wrote that her knee hurts on the stairs. She takes {M2}.");

    expect(await ask("How is Paati?")).toMatchObject({
      sentence:
        "Arjun wrote that her knee hurts on the stairs. She takes Paracetamol 650 mg for knee.",
      people: [
        {
          name: "Paati",
          notes: [{ text: "Knee hurts on the stairs", source: "Arjun, 23 December" }],
          medicines: [{ name: "Paracetamol 650 mg" }],
          // This kind of question never shows tests, even when Sarvam picks one.
          results: [],
        },
      ],
    });
  });

  it("gives the facts and the doctor's number when a doctor should decide", async () => {
    choose("medicine_decision", ["M1"]);
    write("Paati takes {M1}. Please ask Dr. Kumar before changing anything.");

    expect(await ask("Can Paati skip Amlodipine?")).toMatchObject({
      buttons: [{ kind: "call", name: "Dr. Kumar", phone: KUMAR.phone }],
      people: [{ medicines: [{ name: "Amlodipine 5 mg" }] }],
    });
  });

  it("offers the emergency numbers too when someone is unwell", async () => {
    choose("unwell", []);
    write("A doctor should say what to give. Please ask Dr. Kumar.");
    const { buttons } = await ask("Paati has a cold, what can I give?");
    expect(buttons.map(({ kind }) => kind)).toEqual(["call", "emergency_numbers"]);
  });
});

describe("what Sarvam is given", () => {
  it("never holds a dose or a result, or another person's records", async () => {
    await ask("What does Paati take?");
    const [facts] = vi.mocked(requestChoice).mock.lastCall ?? [];

    expect(facts?.people.map(({ name }) => name)).toEqual(["Paati"]);
    expect(JSON.stringify(facts)).not.toMatch(/5 mg|650|132|141/);
  });

  it("gives the writing step only the chosen records", async () => {
    choose("medicines", ["M1", "M99"]);
    await ask("What does Paati take for BP?");
    const [, facts] = vi.mocked(requestAnswer).mock.lastCall ?? [];
    expect(facts?.people[0].medicines.map(({ name }) => name)).toEqual(["Amlodipine"]);
  });
});

describe("a broken rule", () => {
  it.each([
    ["an invented dose", "Paati takes {M1}, which is 10 mg."],
    ["an invented medicine", "Paati takes {M1} and also Zinkol."],
    ["an invented purpose", "Paati takes {M1} for her heart."],
    ["a medicine being over", "{M1} is over."],
    ["a record that was not chosen", "Paati takes {M2}."],
    ["a wrong time", "Paati takes {M1} at night."],
    ["another medicine's time", "Paati takes {M1} {M2.when}."],
    ["a verdict", "Paati takes {M1}, and that is safe."],
  ])("asks again after %s, then uses our own sentence", async (name, badAnswer) => {
    choose("medicines", ["M1"]);
    write(badAnswer, badAnswer);

    expect(await ask("What does Paati take for BP?")).toMatchObject({
      sentence: fill(phrases.answers.foundTitle, { person: "Paati" }),
      people: [{ medicines: [{ name: "Amlodipine 5 mg" }] }],
    });
    expect(requestAnswer).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["an invented doctor", "Paati takes {M1}. Please ask Dr. Leela."],
    ["an unfounded comfort", "Paati is well. Paati takes {M1}."],
    ["a false promise", "Paati takes {M1}. I have set a reminder."],
    ["a phone number", "Paati takes {M1}. Ring 90000 00000."],
    ["our own instructions", "Paati takes {M1}. Ask about the newest complaint."],
  ])("asks again after %s, then keeps only the good sentence", async (name, badAnswer) => {
    choose("medicines", ["M1"]);
    write(badAnswer, badAnswer);

    expect((await ask("What does Paati take for BP?")).sentence).toBe(
      "Paati takes Amlodipine 5 mg for BP.",
    );
    expect(requestAnswer).toHaveBeenCalledTimes(2);
  });

  it("never keeps half a list when every medicine was asked for", async () => {
    chooseEveryMedicineAtNight();
    write("Paati takes {M3} at night.", "Paati takes {M3} at night.");
    const { sentence, people } = await ask("What does Paati take at night?");

    expect(sentence).toBe(fill(phrases.answers.foundTitle, { person: "Paati" }));
    expect(people[0].medicines).toHaveLength(2);
  });

  it("never says that someone takes nothing", async () => {
    const nothing = "Arjun does not take any medicines.";
    vi.mocked(requestAnswer).mockResolvedValue(
      JSON.stringify({ answer: nothing, next_questions: [] }),
    );
    expect((await ask("What does Arjun take?")).sentence).not.toContain("not take any");
  });

  it("lists every medicine taken at the time asked about", async () => {
    chooseEveryMedicineAtNight();
    write("Paati takes {M2} and {M3} at night.");
    const { people: shown } = await ask("What does Paati take at night?");
    expect(shown[0].medicines.map(({ name }) => name)).toEqual([
      "Paracetamol 650 mg",
      "Atorvastatin 10 mg",
    ]);
  });

  it("treats a plain name as its record, so the dose and caution still come with it", async () => {
    choose("medicines", ["M3"]);
    write("Paati has Atorvastatin saved.");
    expect((await ask("Atorvastatin for Paati?")).sentence).toContain(
      "Atorvastatin 10 mg (not on the latest prescription)",
    );
  });

  it("gives a result its own date", async () => {
    choose("results", ["T2"]);
    write("Her fasting sugar was {T2}.");
    expect((await ask("Paati's sugar in September?")).sentence).toMatch(
      /on (14 December|15 September)\.$/,
    );
  });

  it("carries a caution with the medicine's name", async () => {
    choose("medicines", ["M3"]);
    write("Paati has {M3} saved.");
    expect((await ask("Atorvastatin for Paati?")).sentence).toBe(
      "Paati has Atorvastatin 10 mg (not on the latest prescription) saved.",
    );
  });

  it("keeps the facts when a translation changes a dose", async () => {
    vi.mocked(getRequestPhrases).mockResolvedValue(loadPhrases("ta"));
    vi.mocked(requestSpokenTranslation).mockResolvedValue("Paati Amlodipine 50 mg");
    choose("medicines", ["M1"]);
    write("Paati takes {M1}.");

    expect((await ask("What does Paati take?")).sentence).toBe(
      fill(loadPhrases("ta").answers.foundTitle, { person: "Paati" }),
    );
  });

  it("never translates when medicines are taken, because a list once mixed the times up", async () => {
    const tamil = await loadPhrases("ta");
    vi.mocked(getRequestPhrases).mockResolvedValue(tamil);
    vi.mocked(requestAnswer).mockResolvedValue(
      JSON.stringify({
        answer: "Paati takes {M1} {M1.when}, {M2} {M2.when} and {M3} {M3.when}.",
        next_questions: [],
      }),
    );
    const answer = await answerQuestion("When does Paati take her tablets?");

    expect(requestSpokenTranslation).not.toHaveBeenCalled();
    expect(answer).toMatchObject({
      sentence: fill(tamil.answers.foundTitle, { person: "Paati" }),
    });
  });

  it("still sends people to the doctor when Sarvam can't write", async () => {
    choose("medicine_decision", ["M1"]);
    vi.mocked(requestAnswer).mockRejectedValue(new ApiError("ai_unavailable"));
    expect(await ask("Can Paati skip Amlodipine?")).toMatchObject({
      sentence: phrases.answers.adviceText,
      people: [{ medicines: [{ name: "Amlodipine 5 mg" }] }],
    });
  });
});

describe("who it is about", () => {
  it("asks when two people fit", async () => {
    vi.mocked(requireFamily).mockResolvedValue(
      createFamily("Priya", [...family.people, ...family.people]),
    );
    expect(await answerQuestion("What tablets does Paati take?")).toMatchObject({
      title: phrases.answers.whoTitle,
    });
  });

  it("uses what was on screen for that tablet, though nobody is named", async () => {
    const [, , atorvastatin] = createMedicines(PAATI);
    const previous = { personId: PAATI, question: "Night?", rowIds: [atorvastatin.id] };

    expect(await answerQuestion("Who prescribed that tablet?", previous)).toMatchObject({
      people: [{ medicines: [{ name: "Atorvastatin 10 mg" }] }],
    });
  });
});

describe("emergency", () => {
  it("shows our own numbers at once, without the other steps", async () => {
    expect(await answerQuestion("Paati fell down")).toMatchObject({
      phoneNumbers: [{ phoneNumber: "112" }, { phoneNumber: "108" }, { phoneNumber: "104" }],
    });
    expect(requestChoice).not.toHaveBeenCalled();
  });

  it("fails openly when Sarvam is down, so the screen can link to the numbers", async () => {
    vi.mocked(requestIntent).mockRejectedValue(new ApiError("ai_unavailable"));
    await expect(answerQuestion("Paati fell down")).rejects.toThrow(ApiError);
  });
});
