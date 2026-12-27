import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LetterCall } from "@/components/letters/letter-call";
import { LetterListen } from "@/components/letters/letter-listen";
import { KolamMark } from "@/components/ui/kolam-mark";
import { Loading } from "@/components/ui/loading";
import { PageTitle } from "@/components/ui/page-title";
import { ReadPage } from "@/components/ui/read-page";
import { readCallRows } from "@/server/calls/get-calls";
import { getFamily } from "@/server/family/get-family";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { findLetter, readSavedLetter } from "@/server/letters/sunday-letter";
import { formatDate, getToday } from "@/shared/format-date";

export const generateMetadata = createTitle("letter");

export default async function LetterPage() {
  const { menu, titles } = await getPhrases();

  return (
    <ReadPage>
      <PageTitle isBackOnPhoneOnly backHref="/home" backLabel={menu.home}>
        {titles.letter}
      </PageTitle>
      <Suspense fallback={<Loading />}>
        <SavedLetter />
      </Suspense>
    </ReadPage>
  );
}

async function SavedLetter() {
  // The last two are used further down, from what React keeps for this page.
  const [{ language, letter: words }, family] = await Promise.all([
    getPhrases(),
    getFamily(),
    readSavedLetter(),
    readCallRows(),
  ]);

  if (!family) {
    redirect("/setup");
  }

  const letter = await findLetter(family, language);

  // Home writes it, and shows the way here only when it is ready.
  if (!letter?.written) {
    redirect("/home");
  }

  const { body, person } = letter.written;
  const { peopleRows } = await readCallRows();

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <p className="body yn-muted">{formatDate(letter.date, getToday(), language)}</p>
        <LetterListen text={body} />
      </div>
      <div className="letter flex flex-col gap-4" lang={language}>
        {body.split("\n\n").map((paragraph) => (
          <p key={paragraph} className="wrap-anywhere">
            {paragraph}
          </p>
        ))}
      </div>
      <p className="small yn-muted flex items-center gap-3 pb-3">
        <span className="flex-none text-action">
          <KolamMark size={32} />
        </span>
        {words.writtenBy}
      </p>
      <LetterCall
        personId={person.id}
        name={person.name}
        phone={peopleRows.find(({ id }) => id === person.id)?.phone ?? null}
      />
    </>
  );
}
