import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { CallNote } from "@/components/calls/call-note";
import { Loading } from "@/components/ui/loading";
import { ReadPage } from "@/components/ui/read-page";
import { getCalls } from "@/server/calls/get-calls";
import { getFamily } from "@/server/family/get-family";
import { createTitle } from "@/server/language/create-title";
import { getToday } from "@/shared/format-date";

export const generateMetadata = createTitle("afterCall");

type CallPageProps = PageProps<"/[language]/calls/[id]">;

export default function CallPage({ params }: CallPageProps) {
  return (
    <ReadPage isWide>
      <Suspense fallback={<Loading />}>
        <SavedCall params={params} />
      </Suspense>
    </ReadPage>
  );
}

async function SavedCall({ params }: Pick<CallPageProps, "params">) {
  const { id } = await params;
  const family = await getFamily();

  if (!family) {
    redirect("/setup");
  }

  const call = (await getCalls()).find((saved) => saved.id === id);

  // Others read the note on the person's own page. Only the caller can write it.
  if (call?.caller_id !== family.me.id) {
    notFound();
  }

  return (
    <CallNote
      callId={call.id}
      savedNote={call.note}
      canUndo={call.called_on === getToday()}
      nextPage={call.note ? `/people/${call.about_id}/health` : "/home"}
    />
  );
}
