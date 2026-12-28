// The kinds of question Nalam AI answers. Sarvam picks one, and then gets only the records and the
// instructions for that kind. With everything at once, it recited all of it.

import { z } from "zod";

type ButtonName =
  | "call_doctor"
  | "call_person"
  | "note_a_call"
  | "set_reminder"
  | "add_document"
  | "change_language";
type Rows = "notes" | "medicines" | "tests";

type AnswerKind = {
  /** How Sarvam knows this kind. */
  means: string;
  rows: Rows[];
  /** What Sarvam should say. No example names here: it once copied a doctor's name from one. */
  say: string;
  button: ButtonName | null;
};

export const ANSWER_KINDS = {
  how_someone_is: {
    means: "how a person, or everyone, is or has been",
    rows: ["notes", "medicines"],
    say: "For each person who has something saved: first copy last_call. Then what the newest note says. If notes is empty, never mention a note. Name the medicines they take, without times, only if notes is empty.",
    button: "call_person",
  },
  what_to_ask_them: {
    means: "what to ask or talk about on the next call",
    rows: ["notes", "medicines"],
    say: "Suggest 2 things to ask, from the newest note first. If notes is empty, suggest everyday things: how the day went, or how they slept. Write them as things to ask, beginning with: Ask. Never mention last_call.",
    button: "call_person",
  },
  what_to_ask_the_doctor: {
    means: "what to ask or tell a doctor",
    rows: ["notes", "medicines", "tests"],
    say: "Suggest 2 or 3 things to ask the doctor: what can be done about the complaint in the newest note, saying which complaint it is; whether they should still take each one in ask_if_still_needed, written as its blank, without saying why; and what their newest result means, with the test's name before its blank. Leave out what isn't given, and never mention a note. Write them as things to ask.",
    button: "call_doctor",
  },
  what_a_doctor_said: {
    means: "what a doctor said, thought or advised about something",
    rows: ["medicines"],
    say: "Say gently that what the doctor said isn't saved, only the prescriptions. Then name the medicines given, and who prescribed them. If medicines is empty, leave that out.",
    button: null,
  },
  medicines: {
    means:
      "which medicines, whether or when someone takes one, what a medicine is or is for, or who prescribed it",
    rows: ["medicines"],
    say: "Answer exactly what is asked: which ones, when, or which doctor. Name every medicine in must_name. Write {M1.when} only if they ask when. If they ask about a time of day, write {M1.when} after every medicine, even one with nothing in taken, and end the sentence there: {M1} {M1.when} and {M2} {M2.when}. Never write the time yourself, and never say when someone doesn't take one. If they ask what a medicine is, say who takes it. If they ask what a medicine is for and its for is null, say only that nobody has saved what it is for yet, and that the doctor can tell the asker. If medicines is empty, say only that no medicine is saved for this person yet, and that they can add a prescription. Never say that someone takes none.",
    button: null,
  },
  results: {
    means: "what a test result was",
    rows: ["tests"],
    say: "Give the result asked for, with its test. If that test isn't there, say gently that it isn't saved yet, and that they can add the report that has it.",
    button: null,
  },
  is_result_fine: {
    means: "whether a result is too much, too little or fine, or what it means for the person",
    rows: ["tests", "medicines"],
    say: "Give the newest result, and the one before it if there is one, with the test's name. Then say that their doctor, by name if a medicine shows one, can tell what that means for them.",
    button: "call_doctor",
  },
  medicine_decision: {
    means:
      "whether to give, take, change, miss, double, mix or end a medicine, a missed dose, or whether one is right",
    rows: ["medicines"],
    say: "Name the medicine it is about, that they take it, and who prescribed it. Then: Please ask that doctor, by name, before changing anything.",
    button: "call_doctor",
  },
  unwell: {
    means: "someone has a complaint now, and what to do or give",
    rows: ["notes", "medicines"],
    say: "Say kindly that a doctor should say what to give, and name their doctor. Say what to tell the doctor: the complaint, and the medicines they take now.",
    button: "call_doctor",
  },
  meaning_of_a_word: {
    means: "what a test, an illness or a medical word means in general, but not a medicine",
    rows: [],
    say: "Explain it in one simple sentence, in general. Never a dose, side effect, cause or treatment, and never what a result should be.",
    button: null,
  },
  not_saved: {
    means: "a medicine, result, doctor or visit that is not in what is saved",
    rows: [],
    say: "Name what they asked for and whose it is, and say that it isn't saved yet. Then: You can add the prescription or report that has it.",
    button: "add_document",
  },
  wants_a_reminder: {
    means: "wants to be reminded to call someone",
    rows: [],
    say: "Say that they can choose how often with the button below.",
    button: "set_reminder",
  },
  tells_something: {
    means: "tells what someone said or a value they measured, and asks nothing",
    rows: [],
    say: "Reply kindly to what they told you, and say that they can note it with the button below.",
    button: "note_a_call",
  },
  change_language: {
    means: "wants another language",
    rows: [],
    say: "Say that they can choose the language with the button below.",
    button: "change_language",
  },
  small_talk: {
    means: "a greeting, thanks, unclear words, or anything not about the family",
    rows: [],
    say: "Reply kindly in a few words. If it isn't about the family, say gently that you only know about the family. Then offer one thing you can tell them: how someone is, their medicines, or their test results. Never say what is or isn't saved, or whether there is news.",
    button: null,
  },
} satisfies Record<string, AnswerKind>;

export type AnswerKindName = keyof typeof ANSWER_KINDS;
export const answerKindSchema = z.enum(
  Object.keys(ANSWER_KINDS) as [AnswerKindName, ...AnswerKindName[]],
);
