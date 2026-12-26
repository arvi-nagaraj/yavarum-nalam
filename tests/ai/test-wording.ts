// Shows how Sarvam words an answer, and whether our own check lets it through. One paid call for
// each question, and saved replies are reused. A person must read the sentences too.
// To run only one, add its name after test-wording.

import {
  createMedicineFacts,
  createPrescriberFacts,
  createResultFacts,
} from "@/server/ask/answer-facts";
import { wordAnswer } from "@/server/ask/word-answer";
import { parseWording, requestWording } from "@/server/sarvam/request-wording";
import { loadPhrases } from "@/server/language/load-phrases";
import { languageSchema } from "@/shared/languages";
import { getSavedOrNewReply } from "@/tests/ai/get-saved-or-new-reply";
import { createMedicines, createReadings } from "@/tests/server/ask/family-records";
import type { ListAnswer } from "@/shared/schemas/ask";

const PERSON = "Paati";
const VERSION = "wording5";
const [amlodipine, paracetamol] = createMedicines(PERSON);
const [[fasting], [afterFood]] = createReadings(PERSON);
const fastingResult = { name: "Fasting sugar", value: "132 mg/dL", reading: fasting };
const afterFoodResult = { name: "Sugar after food", value: "180 mg/dL", reading: afterFood };

const cases = [
  ["en-when", "When does Paati take Amlodipine?", createMedicineFacts(PERSON, [amlodipine], null)],
  [
    "en-for",
    "What does Paati take Amlodipine for?",
    createMedicineFacts(PERSON, [amlodipine], null),
  ],
  ["en-result", "What was Paati's last fasting sugar?", createResultFacts(PERSON, [fastingResult])],
  [
    "ta-all",
    "பாட்டி இப்ப என்னென்ன மாத்திரை சாப்பிடறாங்க?",
    createMedicineFacts(PERSON, [amlodipine, paracetamol], null),
  ],
  [
    "ta-night",
    "பாட்டி night என்ன tablet சாப்பிடுவாங்க?",
    createMedicineFacts(PERSON, [paracetamol], "night"),
  ],
  [
    "ta-who",
    "அந்த மாத்திரையை prescribe பண்ண doctor யாரு?",
    createPrescriberFacts(PERSON, [amlodipine]),
  ],
  ["ta-result", "பாட்டியோட sugar எவ்வளவு இருந்துச்சு?", createResultFacts(PERSON, [fastingResult])],
  [
    "ta-latin",
    "Paati eppo Amlodipine saapiduvaanga?",
    createMedicineFacts(PERSON, [amlodipine], null),
  ],
  ["kn-when", "ಅಜ್ಜಿ Amlodipine ಯಾವಾಗ ತಗೋತಾರೆ?", createMedicineFacts(PERSON, [amlodipine], null)],
  ["kn-who", "ಈ ಮಾತ್ರೆ ಯಾವ ಡಾಕ್ಟರ್ ಕೊಟ್ಟಿದ್ದು?", createPrescriberFacts(PERSON, [amlodipine])],
  ["hi-when", "दादी Amlodipine कब लेती हैं?", createMedicineFacts(PERSON, [amlodipine], null)],
  // The chosen language wins over the one that was spoken.
  [
    "ta-asked-in-hindi",
    "दादी Amlodipine कब लेती हैं?",
    createMedicineFacts(PERSON, [amlodipine], null),
  ],
  [
    "hi-asked-in-tamil",
    "அந்த மாத்திரையை prescribe பண்ண doctor யாரு?",
    createPrescriberFacts(PERSON, [amlodipine]),
  ],
  [
    "kn-asked-in-english",
    "What does Paati take now?",
    createMedicineFacts(PERSON, [amlodipine, paracetamol], null),
  ],
  [
    "hi-results",
    "दादी की शुगर की रिपोर्ट दिखाओ",
    createResultFacts(PERSON, [fastingResult, afterFoodResult]),
  ],
] as const;

const emptyAnswer: ListAnswer = {
  kind: "medicines",
  sentence: "",
  language: "en",
  nextQuestions: [],
  personId: PERSON,
  medicines: [],
};

export async function runTest() {
  const wantedId = process.argv.find((argument) => cases.some(([id]) => id === argument));

  for (const [id, question, facts] of cases) {
    if (facts && (!wantedId || id === wantedId)) {
      await showAnswer(id, question, facts);
    }
  }
}

async function showAnswer(
  id: string,
  question: string,
  facts: NonNullable<ReturnType<typeof createPrescriberFacts>>,
) {
  let written = "";
  let tookMilliseconds = 0;
  const answer = await wordAnswer(emptyAnswer, {
    question,
    facts,
    phrases: loadPhrases(languageSchema.parse(id.slice(0, 2))),
    medicineNames: ["Amlodipine", "Paracetamol", "Atorvastatin"],
    hasMedicines: true,
    hasResults: true,
    ask: async (request) => {
      const saved = await getSavedOrNewReply(`${VERSION}-${id}`, () => requestWording(request));
      written = String(saved.reply);
      tookMilliseconds = saved.tookMilliseconds;
      return written;
    },
  });
  const { data } = parseWording(written);

  console.info(`\n${id} ${tookMilliseconds}ms: ${question}`);
  console.info(`  wrote  ${data?.answer}`);
  console.info(`  shown  ${answer.sentence}`);
  console.info(`  next   ${data?.next_questions.join(" / ")}`);
  console.info(`  kept   ${answer.nextQuestions.join(" / ")}`);
}
