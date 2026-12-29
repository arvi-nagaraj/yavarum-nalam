import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AskScreen } from "@/components/ask/ask-screen";
import { Loading } from "@/components/ui/loading";
import { getRecords, listSavedItems } from "@/server/ask/get-saved-items";
import { getFamily, type Family } from "@/server/family/get-family";
import { findReadyQuestions, readSavedQuestions } from "@/server/home/ready-questions";
import { getReadingRows } from "@/server/health/get-readings";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { getMedicines } from "@/server/medicines/get-medicines";
import { LONGEST_QUESTION_LETTERS } from "@/shared/schemas/ask";

export const generateMetadata = createTitle("ask");

type AskPageProps = PageProps<"/[language]/ask">;

export default function AskPage({ searchParams }: AskPageProps) {
  return (
    <Suspense fallback={<Loading />}>
      <AskFamily searchParams={searchParams} />
    </Suspense>
  );
}

/** Answers come from the family's own records, so there must be a family first. */
async function AskFamily({ searchParams }: Pick<AskPageProps, "searchParams">) {
  const { language } = await getPhrases();
  // The database gives only the person's own family, so nothing here needs to wait for another.
  const [family] = await Promise.all([
    getFamily(),
    getMedicines(),
    getReadingRows(),
    readSavedQuestions(language),
  ]);

  if (!family) {
    redirect("/setup");
  }

  // Home sends a question this way. A new one starts a new screen, which checks it came from Home.
  const { question } = await searchParams;
  const firstQuestion = typeof question === "string" ? question.trim() : "";

  const readyQuestions = await getReadyQuestions(family);

  return (
    <AskScreen
      key={firstQuestion}
      firstQuestion={firstQuestion.slice(0, LONGEST_QUESTION_LETTERS)}
      readyQuestions={readyQuestions}
    />
  );
}

/** Null when they are out of date. The page then has new ones written. */
async function getReadyQuestions(family: Family) {
  const items = listSavedItems(await getRecords(family.people));

  if (items.length === 0) {
    return [];
  }

  return findReadyQuestions(family, items, (await getPhrases()).language);
}
