import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AskScreen } from "@/components/ask/ask-screen";
import { Message } from "@/components/ui/message";
import { getFamily } from "@/server/family/get-family";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.ask };

export default function AskPage() {
  return (
    <Suspense
      fallback={
        <div className="p-5 laptop:px-7">
          <Message isWaiting title={phrases.states.loading} />
        </div>
      }
    >
      <AskFamily />
    </Suspense>
  );
}

/** Answers come from the family's own records, so there must be a family first. */
async function AskFamily() {
  return (await getFamily()) ? <AskScreen /> : redirect("/setup");
}
