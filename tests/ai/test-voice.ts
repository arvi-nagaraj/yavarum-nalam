// Sends recorded sentences to Saaras, with and without hints, then reads the heard text.

import { readFile } from "node:fs/promises";
import { getGivenName } from "@/server/ask/find-people";
import { resolvePerson } from "@/server/ask/resolve-person";
import { buildRecapDraft } from "@/server/recaps/build-recap-draft";
import { findClearReadings } from "@/server/recaps/find-clear-readings";
import { parseIntent } from "@/server/sarvam/intent-form";
import { requestIntent } from "@/server/sarvam/request-intent";
import { parseRecap, requestRecap } from "@/server/sarvam/request-recap";
import { requestTranscript } from "@/server/sarvam/request-transcript";
import { getSavedOrNewReply } from "@/tests/ai/get-saved-or-new-reply";
import { findPerson, medicineNames, people, savedItems, today } from "@/tests/ai/test-family";
import questions from "@/tests/data/questions.json";
import recaps from "@/tests/data/recaps.json";

const RECORDED = ["question-01", "question-03", "question-13", "question-15", "recap-01"];
const sentences: { id: string; text: string }[] = [...questions, ...recaps];

export async function runTest() {
  const results = [];

  for (const id of RECORDED) {
    const sound = await readSound(id);
    const plain = await listenAndRead(id, sound, "plain", []);
    const hinted = await listenAndRead(id, sound, "hints", buildHints());
    results.push({ id, shouldSay: findSentence(id, sentences).text, plain, hinted });
  }

  console.info(JSON.stringify({ hints: buildHints(), results }, null, 1));
}

async function readSound(id: string) {
  const sound = await readFile(`tests/data/voice/${id}.ogg`);
  return new File([new Uint8Array(sound)], `${id}.ogg`, { type: "audio/ogg" });
}

function buildHints() {
  const familyNames = people.flatMap((person) => [
    person.name,
    ...Object.values(person.callsThem ?? {}),
    getGivenName(person),
  ]);

  return [...new Set([...familyNames, ...medicineNames])].filter((name) => name !== undefined);
}

async function listenAndRead(id: string, sound: File, version: string, hints: string[]) {
  const name = `voice-${id}-${version}`;
  const listened = await getSavedOrNewReply(name, () => requestTranscript(sound, hints));
  const heard = listened.reply as Awaited<ReturnType<typeof requestTranscript>>;
  const read = id.startsWith("recap")
    ? await readRecap(`${name}-read`, id, heard.transcript)
    : await readQuestion(`${name}-read`, id, heard.transcript);

  return {
    heard: heard.transcript,
    language: heard.language_code,
    languageCertainty: heard.language_probability,
    listenMilliseconds: listened.tookMilliseconds,
    numbers: heard.transcript.match(/\d+(\.\d+)?/g) ?? [],
    clearReadings: findClearReadings(heard.transcript),
    medicineNames: medicineNames.filter((medicine) => heard.transcript.includes(medicine)),
    ...read,
  };
}

async function readQuestion(name: string, id: string, text: string) {
  const { expected, speaker: speakerName, previousPerson } = findSentence(id, questions);
  const speaker = findPerson(speakerName);
  const { reply, tookMilliseconds } = await getSavedOrNewReply(name, () =>
    requestIntent({ text, speaker, people, items: savedItems, shownItems: [], today }),
  );
  const intent = parseIntent(String(reply)).data ?? null;
  const person = resolvePerson(text, { speaker, people, previousPerson }).person?.name ?? null;
  const isRight = intent?.type === expected.type && person === expected.person;

  return { type: intent?.type, person, isRight, expected, readMilliseconds: tookMilliseconds };
}

async function readRecap(name: string, id: string, text: string) {
  const { expected, speaker: speakerName, about } = findSentence(id, recaps);
  const speaker = findPerson(speakerName);
  const { reply, tookMilliseconds } = await getSavedOrNewReply(name, () =>
    requestRecap({ text, about: findPerson(about), speaker }),
  );
  const draft = buildRecapDraft(text, parseRecap(String(reply)));
  const person = resolvePerson(text, { speaker, people }).person?.name ?? null;

  return { person, draft, expected, readMilliseconds: tookMilliseconds };
}

function findSentence<Sentence extends { id: string }>(id: string, sentences: Sentence[]) {
  const sentence = sentences.find((candidate) => candidate.id === id);

  if (!sentence) {
    throw new Error(`No sentence is called ${id}`);
  }

  return sentence;
}
