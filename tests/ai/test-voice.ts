// Step 4: sends recorded sentences to Saaras, with and without hints, then reads the heard text.

import { readFile } from "node:fs/promises";
import { resolvePerson } from "@/server/ask/resolve-person";
import { buildRecapDraft } from "@/server/recaps/build-recap-draft";
import { findClearReadings } from "@/server/recaps/find-clear-readings";
import { parseIntent } from "@/server/sarvam/intent-form";
import { requestIntent } from "@/server/sarvam/request-intent";
import { parseRecap, requestRecap } from "@/server/sarvam/request-recap";
import { requestTranscript } from "@/server/sarvam/request-transcript";
import { getReply } from "@/tests/ai/saved-reply";
import family from "@/tests/data/family.json";
import questions from "@/tests/data/questions.json";
import recaps from "@/tests/data/recaps.json";
import type { Person } from "@/server/db/types";

const RECORDED = ["question-01", "question-03", "question-13", "question-15", "recap-01"];
const sentences: { id: string; text: string }[] = [...questions, ...recaps];
const people: Person[] = family.people;
const { today } = family;
const medicineNames = family.records.currentMedicines.map((medicine) => medicine.name);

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
    person.fullName.split(" ")[0],
  ]);

  return [...new Set([...familyNames, ...medicineNames])].filter((name) => name !== undefined);
}

async function listenAndRead(id: string, sound: File, version: string, hints: string[]) {
  const name = `voice-${id}-${version}`;
  const listened = await getReply(name, () => requestTranscript(sound, hints));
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
  const { reply, tookMilliseconds } = await getReply(name, () =>
    requestIntent({ text, speaker, people, today }),
  );
  const intent = parseIntent(String(reply)).data ?? null;
  const person = resolvePerson(text, { speaker, people, previousPerson }).person?.name ?? null;
  const isRight = intent?.type === expected.type && person === expected.person;

  return { type: intent?.type, person, isRight, expected, readMilliseconds: tookMilliseconds };
}

async function readRecap(name: string, id: string, text: string) {
  const { expected, speaker: speakerName, about } = findSentence(id, recaps);
  const speaker = findPerson(speakerName);
  const { reply, tookMilliseconds } = await getReply(name, () =>
    requestRecap({ text, about: findPerson(about), speaker, people, today }),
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

function findPerson(name: string) {
  const person = people.find((candidate) => candidate.name === name);

  if (!person) {
    throw new Error(`Nobody in the test family is called ${name}`);
  }

  return person;
}
