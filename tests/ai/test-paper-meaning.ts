// Checks what Sarvam makes of the words on each test paper, then of some harder words.
// The papers themselves are not read again: this uses the replies that test-papers saved.

import { understandPaper, type PaperMeaning } from "@/server/papers/understand-paper";
import { paperReplySchema } from "@/server/sarvam/paper-fields";
import { requestPaperMeaning, type WrittenPaper } from "@/server/sarvam/request-paper-meaning";
import { getSavedOrNewReply } from "@/tests/ai/get-saved-or-new-reply";
import { people } from "@/tests/ai/test-family";
import hardWords from "@/tests/data/paper-words.json";
import papers from "@/tests/data/papers.json";

const DOCTORS = [
  { id: "Dr. Kumar", name: "Dr. Kumar", hospital: "Nalam Clinic" },
  { id: "Dr. Meena", name: "Dr. Meena", hospital: null },
];

export async function runTest() {
  const wrong: object[] = [];
  let total = 0;

  function compare(where: string, correct: unknown, got: unknown) {
    total += 1;

    if (JSON.stringify(correct) !== JSON.stringify(got)) {
      wrong.push({ where, correct: JSON.stringify(correct), got: JSON.stringify(got) });
    }
  }

  for (const { id, expected } of papers.filter((paper) => paper.expected.paperType !== "other")) {
    const { reply } = await getSavedOrNewReply(id, () => {
      throw new Error(`Run test-papers first: ${id} has not been read`);
    });
    const { reply: meaning } = await getSavedOrNewReply(`meaning-${id}`, () =>
      understandPaper(paperReplySchema.parse(reply), { people, doctors: DOCTORS }),
    );
    const { medicines, testKinds, possiblePeople, possibleDoctors } = meaning as PaperMeaning;
    const doctorName = expected.doctor?.name ?? expected.askedForBy;

    expected.medicines?.forEach(({ name, times, food, days }, row) => {
      const correct = { times, food: food ?? "", days: days ? String(days) : "" };
      compare(`${id} ${name}`, correct, medicines[row]);
    });
    expected.results?.forEach(({ test, kind }, row) =>
      compare(`${id} ${test}`, kind, testKinds[row]),
    );
    compare(`${id} patient`, [expected.person], possiblePeople);
    compare(
      `${id} doctor`,
      DOCTORS.map((doctor) => doctor.id).filter((name) => name === doctorName),
      possibleDoctors,
    );
  }

  const { reply, tookMilliseconds } = await getSavedOrNewReply("meaning-hard-words", () =>
    requestPaperMeaning(hardWords.written satisfies WrittenPaper),
  );
  const got = JSON.parse(String(reply));
  const { medicines, tests, samePeople, sameDoctors } = hardWords.expected;

  medicines.forEach((medicine, row) => {
    const { times, food, days } = got.medicines[row] ?? {};
    compare(`hard: ${JSON.stringify(hardWords.written.medicines[row])}`, medicine, {
      row,
      times,
      food,
      days,
    });
  });
  tests.forEach((test, row) =>
    compare(`hard: ${hardWords.written.tests[row].name}`, test.kind, got.tests[row]?.kind),
  );
  compare("hard: patient", samePeople, listSame(got.people));
  compare("hard: doctor", sameDoctors, listSame(got.doctors));

  console.info(`${total - wrong.length} of ${total} right. Hard words took ${tookMilliseconds} ms`);
  console.info(JSON.stringify(wrong, null, 1));
}

function listSame(answers: { label: string; isSameName: boolean }[]) {
  return answers.filter(({ isSameName }) => isSameName).map(({ label }) => label);
}
