// Translates shared/phrases/en.ts into the other languages with Sarvam: npm run translate
// Only new and changed English texts are sent, and saved ones that no longer pass the checks.
// To change a translation, add a note below, or write the right words in corrections.json. A
// person's correction always wins over Sarvam.

import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { findTranslationProblem, matchFullStop } from "@/scripts/sarvam/check-translation";
import {
  parseTranslation,
  requestTranslation,
  type OtherLanguage,
  type TextToTranslate,
} from "@/server/sarvam/request-translation";
import { LANGUAGES } from "@/shared/languages";
import { phrases as english } from "@/shared/phrases/en";

const FOLDER = "shared/phrases";
const CORRECTIONS_PATH = `${FOLDER}/corrections.json`;
const SOURCES_PATH = `${FOLDER}/translated-from.json`;
const TEXTS_IN_ONE_CALL = 20;
const CALLS_AT_ONCE = 6;
/** Fewer, so each one gets more care the second time. */
const TEXTS_IN_ONE_REPAIR = 5;
const MOST_REPAIRS = 2;

/** The same in every language. Aravindh wants the part about the author in English. */
const NOT_TRANSLATED = [
  "language",
  "app.name",
  "app.nameInTamil",
  "landing.authorText",
  "landing.exampleMedicine",
  "landing.exampleQuestionInEnglish",
];

/** Given to Sarvam in place of the English words, where those are in Tamil or can't be translated. */
const MEANINGS: Record<string, string> = {
  "landing.exampleQuestion": "“What does Paati take for her knee pain?”",
  "landing.exampleAnswer": "Paati takes Paracetamol for her knee pain.",
  "landing.habitsTitle": "You only need to do these two things",
};

/** Notes for one text, or for all that start the same way. The first one that fits is used. */
const NOTES: [idStart: string, note: string][] = [
  ["landing.example", "Someone says it aloud. Keep Paracetamol in English letters."],
  ["landing.askTitle", "All you need to do is ask."],
  ["landing.askText", "It is about a grandmother, so use the polite form for her."],
  ["landing.habits", "What the family does to keep the app useful."],
  ["landing.playAgain", "Shows a short animation again."],
  ["menu.label", "Name of the menu, read out to blind people. Main menu."],
  ["menu.home", "The first page of the app. Not a house."],
  ["states.goHome", "Opens the first page of the app. Not a house."],
  ["titles.health", "The page with someone's test results."],
  ["titles.visits", "Visits to the doctor."],
  ["titles.afterCall", "After a phone call with a parent."],
  ["relations.grandmother", "A grandmother on either side."],
  ["relations.granddaughter", "The daughter of one's child."],
  ["relations.grandson", "The son of one's child."],
  ["relations.aunt", "Any aunt: a sister of one's mother or father, or an uncle's wife."],
  ["relations.uncle", "Any uncle: a brother of one's mother or father, or an aunt's husband."],
  ["relations.niece", "The daughter of one's brother or sister."],
  ["relations.nephew", "The son of one's brother or sister."],
  ["relations.mother_in_law", "The mother of one's husband or wife."],
  ["relations.father_in_law", "The father of one's husband or wife."],
  ["relations.daughter_in_law", "The wife of one's son."],
  ["relations.son_in_law", "The husband of one's daughter."],
  ["relations.sister_in_law", "A brother's wife, or a sister of one's husband or wife."],
  ["relations.brother_in_law", "A sister's husband, or a brother of one's husband or wife."],
  ["relations.", "What a family member is to the reader. One everyday word."],
  ["emergency.states.", "The name of an Indian state or territory, as it is usually written."],
  ["emergency.call", "Phone this number."],
  ["emergency.checkedOn", "Someone checked that these phone numbers are right on this date."],
  ["papers.types.lab_report", "A lab's report of a blood test. It is not a prescription."],
  ["papers.names.", "Used inside other sentences, such as: Remove this prescription."],
  ["papers.photo", "Describes a photo of the prescription or report to blind people."],
  ["papers.from", "The prescription or report, and the doctor or lab it is from."],
  ["answers.times.", "A time of day for taking a medicine."],
  ["answers.plain.", "Said aloud as an answer. Be polite about the person."],
  ["answers.emergency", "Someone needs help now. Very short and clear."],
  ["medicines.food", "Said after the time for taking a medicine."],
  ["medicines.for", "What a medicine is for."],
  ["medicines.usedOn", "Where on the body it is put, such as the eye or the knee."],
  ["health.before", "The result before the latest one, and its date."],
  [
    "health.kinds.sugar_fasting",
    "A blood sugar test before eating. Say fasting sugar, as labs do.",
  ],
  ["health.kinds.sugar_random", "A blood sugar test at any time. Say random sugar, as labs do."],
  ["health.kinds.", "A kind of blood test. Use the words people and labs say."],
  ["health.add", "A lab's report of a blood test."],
  ["family.lastPaper", "The newest prescription or report has this date."],
  ["family.has", "Shown beside a person's name in a list."],
  ["check.first.", "On a button that can't be used yet. It says what to do first."],
  ["setup.relation", "A label. A list such as Mother or Brother follows it."],
  ["setup.personName", "A label above a box: the word the family uses, such as Amma."],
  ["setup.talkExample", "An example of what someone may say aloud."],
  ["doctors.callDoctor", "Phone this doctor."],
  ["welcome.beta", "Shown after a language name that is still being checked. One word."],
  ["signIn.startDemo", "A button to try the app without making an account."],
  ["signIn.", "About signing in to the app."],
  ["ask.send", "A button that sends a question."],
  ["ask.listen", "A button that reads the answer aloud."],
  ["ask.stopListening", "Stops the voice that is reading aloud."],
  ["voice.listening", "The app is listening to the person."],
  ["voice.start", "Tap the microphone button and speak."],
  ["voice.askingPermission", "Asks the person to let the app use the microphone."],
  ["voice.", "Shown while someone records their voice."],
  ["setup.moreDetails", "Opens two more boxes: the person's full name, and phone number."],
  ["setup.addAnother", "A button that adds one more family member."],
  ["family.newLinkWarning", "The link is an invitation. The earlier link stops working."],
  ["settings.signOutWarning", "The link is an invitation from the family."],
];

type Sources = Partial<Record<OtherLanguage, Record<string, string>>>;

export async function run() {
  // One can be named: npm run translate -- ta
  const languages = LANGUAGES.filter(
    (language): language is OtherLanguage =>
      language !== "en" && (!process.argv[3] || process.argv[3] === language),
  );
  const sources: Sources = JSON.parse(await readFile(SOURCES_PATH, "utf8").catch(() => "{}"));

  const corrections: Sources = JSON.parse(await readFile(CORRECTIONS_PATH, "utf8"));
  const results = await Promise.all(
    languages.map(async (language) => [
      language,
      await translateInto(language, sources[language] ?? {}, corrections[language] ?? {}),
    ]),
  );
  const newSources = { ...sources, ...Object.fromEntries(results) };
  await writeFile(SOURCES_PATH, `${JSON.stringify(newSources, null, 2)}\n`);
}

/** Gives back which English text each translation was made from, as a short hash. */
async function translateInto(
  language: OtherLanguage,
  madeFrom: Record<string, string>,
  corrections: Record<string, string>,
) {
  const path = `${FOLDER}/${language}.json`;
  const saved = listTexts(JSON.parse(await readFile(path, "utf8").catch(() => "{}")));
  const wanted = Object.entries({ ...listTexts(english), ...MEANINGS }).filter(
    ([id]) => !NOT_TRANSLATED.includes(id),
  );
  const changed = wanted.filter(
    ([id, text]) =>
      !corrections[id] &&
      (!saved[id] ||
        madeFrom[id] !== hash(id, text) ||
        findTranslationProblem(text, saved[id], language) !== null),
  );
  console.info(`${language}: ${changed.length} of ${wanted.length} texts to translate`);

  const texts = changed.map(([id, text]) => ({ id, english: text, note: findNote(id) }));
  const drafts = await translateAll(texts, language);
  const reviewed = await translateAll(
    texts.map((text) => ({ ...text, draft: drafts[text.id] })),
    language,
  );

  const finished = { ...saved, ...corrections };
  const newMadeFrom = Object.fromEntries(wanted.map(([id]) => [id, madeFrom[id] ?? ""]));

  for (const [id, text] of changed) {
    const translation = reviewed[id] ?? drafts[id];
    // Left in English, and tried again next time.
    finished[id] = translation ?? text;
    newMadeFrom[id] = translation ? hash(id, text) : "";

    if (!translation) {
      console.warn(`${language}: ${id} is still in English`);
    }
  }

  for (const [id, text] of wanted) {
    finished[id] = matchFullStop(text, finished[id], language);
  }

  await writeFile(path, `${JSON.stringify(rebuild(english, finished), null, 2)}\n`);
  return newMadeFrom;
}

/** Only translations that passed the checks come back. The others are sent again, with the reason. */
async function translateAll(texts: TextToTranslate[], language: OtherLanguage) {
  const good: Record<string, string> = {};
  let waiting = texts;

  for (let attempt = 0; attempt <= MOST_REPAIRS && waiting.length > 0; attempt += 1) {
    const size = attempt === 0 ? TEXTS_IN_ONE_CALL : TEXTS_IN_ONE_REPAIR;
    const groups = Array.from({ length: Math.ceil(waiting.length / size) }, (empty, index) =>
      waiting.slice(index * size, (index + 1) * size),
    );
    const found = await runInTurns(groups, (group) => translateGroup(group, language));
    const replies = Object.fromEntries(found.flat().map(({ id, text }) => [id, text.trim()]));

    waiting = waiting.flatMap((text) => {
      const reply = replies[text.id];
      const problem = reply
        ? findTranslationProblem(text.english, reply, language)
        : "It was missing from the last reply.";

      if (problem === null) {
        good[text.id] = reply;
        return [];
      }

      return [{ ...text, problem }];
    });
  }

  return good;
}

async function translateGroup(group: TextToTranslate[], language: OtherLanguage) {
  const reply = await requestTranslation(group, language).catch(() => "");

  return parseTranslation(reply).data?.texts ?? [];
}

/** A few at a time, so Sarvam doesn't turn us away for asking too fast. */
async function runInTurns<Item, Result>(items: Item[], work: (item: Item) => Promise<Result>) {
  const results: Result[] = [];

  for (let start = 0; start < items.length; start += CALLS_AT_ONCE) {
    results.push(...(await Promise.all(items.slice(start, start + CALLS_AT_ONCE).map(work))));
  }

  return results;
}

/** { check: { save: "Save" } } becomes { "check.save": "Save" }. */
function listTexts(value: unknown, id = ""): Record<string, string> {
  if (typeof value === "string") {
    return { [id]: value };
  }

  const parts = Object.entries(value as object).map(([name, part]) =>
    listTexts(part, id ? `${id}.${name}` : name),
  );
  return Object.assign({}, ...parts);
}

/** The English words again, with each text swapped for its translation. */
function rebuild(value: unknown, texts: Record<string, string>, id = ""): unknown {
  if (typeof value === "string") {
    return texts[id] ?? value;
  }

  const join = (name: string | number) => (id ? `${id}.${name}` : String(name));

  return Array.isArray(value)
    ? value.map((part, index) => rebuild(part, texts, join(index)))
    : Object.fromEntries(
        Object.entries(value as object)
          .filter(([name]) => join(name) !== "language")
          .map(([name, part]) => [name, rebuild(part, texts, join(name))]),
      );
}

function findNote(id: string) {
  return NOTES.find(([start]) => id.startsWith(start))?.[1];
}

/** The note counts too, so changing it asks for a new translation. */
function hash(id: string, text: string) {
  return createHash("sha256")
    .update(`${text}\n${findNote(id) ?? ""}`)
    .digest("hex")
    .slice(0, 12);
}
