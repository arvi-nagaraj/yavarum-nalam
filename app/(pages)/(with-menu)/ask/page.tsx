import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AskScreen } from "@/components/ask/ask-screen";
import { Message } from "@/components/ui/message";
import { getFamily } from "@/server/family/get-family";
import { phrases } from "@/shared/phrases/en";
import { LONGEST_QUESTION_LETTERS } from "@/shared/schemas/ask";

export const metadata = { title: phrases.titles.ask };

type AskPageProps = PageProps<"/ask">;

export default function AskPage({ searchParams }: AskPageProps) {
  return (
    <Suspense
      fallback={
        <div className="p-5 laptop:px-7">
          <Message isWaiting title={phrases.states.loading} />
        </div>
      }
    >
      <AskFamily searchParams={searchParams} />
    </Suspense>
  );
}

/** Answers come from the family's own records, so there must be a family first. */
async function AskFamily({ searchParams }: Pick<AskPageProps, "searchParams">) {
  const family = await getFamily();

  if (!family) {
    redirect("/setup");
  }

  const someoneElse = family.people.find((person) => !person.isMe);

  // Home sends a question this way. A new one starts a new screen.
  const { question, spoken } = await searchParams;
  const firstQuestion = typeof question === "string" ? question.trim() : "";

  return (
    <AskScreen
      key={firstQuestion}
      firstQuestion={firstQuestion.slice(0, LONGEST_QUESTION_LETTERS)}
      isFirstSpoken={spoken !== undefined}
      exampleName={someoneElse?.name ?? null}
    />
  );
}
