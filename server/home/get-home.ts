// Everything Home shows, worked out once for the ask box and the page below it.

import { redirect } from "next/navigation";
import { cache } from "react";
import { getRecords, listSavedItems } from "@/server/ask/get-saved-items";
import { getCallPlan, readCallRows } from "@/server/calls/get-calls";
import { findSavedReminder } from "@/server/calls/reminder";
import { getFamily } from "@/server/family/get-family";
import { getReadingRows } from "@/server/health/get-readings";
import { listStartSteps } from "@/server/home/list-start-steps";
import {
  countExpectedQuestions,
  findReadyQuestions,
  readSavedQuestions,
} from "@/server/home/ready-questions";
import { hasChoice } from "@/server/home/start-choices";
import { findLetter, readSavedLetter } from "@/server/letters/sunday-letter";
import { getPhrases } from "@/server/language/get-phrases";
import { getMedicines } from "@/server/medicines/get-medicines";
import { getDoctors, getPapers } from "@/server/papers/get-papers";

export const getHome = cache(async () => {
  const { language } = await getPhrases();
  // The database gives only the person's own family, so no read needs to wait for another. The
  // last five are used further down, from what React keeps for this page.
  const [family, { toCheck, saved }, doctors] = await Promise.all([
    getFamily(),
    getPapers(),
    getDoctors(),
    readCallRows(),
    getMedicines(),
    getReadingRows(),
    readSavedQuestions(language),
    readSavedLetter(),
  ]);

  if (!family) {
    redirect("/setup");
  }

  const { me, people, isSample } = family;
  const [plan, records, letter, hasAsked, hasClosedSteps] = await Promise.all([
    getCallPlan(family),
    getRecords(people),
    findLetter(family, language),
    hasChoice("asked", me.id),
    hasChoice("closed", me.id),
  ]);
  const steps = listStartSteps({ ...family, hasSavedPaper: saved.length > 0, hasAsked });
  const nextStep = steps.find(({ isDone }) => !isDone);
  // A visitor's sample family already has everything.
  const openStep = isSample || hasClosedSteps ? undefined : nextStep?.name;
  const hasNews = saved.length > 0 || plan.calls.some((call) => call.note);
  // Two places to ask would confuse, so the box waits until the first steps have asked once.
  const canAsk = hasNews && openStep !== "ask";
  const items = listSavedItems(records);
  const dueMedicines =
    records.find(({ person }) => person.id === plan.due?.person.id)?.medicines ?? [];

  return {
    family,
    toCheck,
    saved,
    doctors,
    plan,
    records,
    letter,
    steps,
    /** The first step to do now. Undefined when they are done or closed. */
    openStep,
    canAsk,
    questions: canAsk ? await findReadyQuestions(family, items, language) : [],
    expectedQuestions: countExpectedQuestions(family, items),
    reminder: plan.due && findSavedReminder(plan.due, dueMedicines, language),
  };
});
