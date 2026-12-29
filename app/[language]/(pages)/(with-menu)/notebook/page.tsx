import { redirect } from "next/navigation";
import { Suspense } from "react";
import { NewsList } from "@/components/news/news-list";
import { AddPaper } from "@/components/papers/add-paper";
import { Loading } from "@/components/ui/loading";
import { Message } from "@/components/ui/message";
import { MiddleBlock } from "@/components/ui/middle-block";
import { ReadPage } from "@/components/ui/read-page";
import { getCalls } from "@/server/calls/get-calls";
import { getFamily } from "@/server/family/get-family";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { listNews } from "@/server/news/list-news";
import { getDoctors, getPapers } from "@/server/papers/get-papers";
import { getToday } from "@/shared/format-date";

export const generateMetadata = createTitle("notebook");

export default async function NotebookPage() {
  const { titles } = await getPhrases();

  return (
    <ReadPage>
      <h1 className="title">{titles.notebook}</h1>
      <Suspense fallback={<Loading page="notebook" />}>
        <Notebook />
      </Suspense>
    </ReadPage>
  );
}

async function Notebook() {
  const { home, notebook } = await getPhrases();
  const family = await getFamily();

  if (!family) {
    redirect("/setup");
  }

  const [calls, { saved }, doctors] = await Promise.all([getCalls(), getPapers(), getDoctors()]);
  const news = listNews(calls, saved);

  if (news.length === 0) {
    return (
      <MiddleBlock>
        <Message centered="onLaptop" title={home.noNews} text={notebook.emptyText}>
          <AddPaper personId={family.me.id} isQuiet />
        </Message>
      </MiddleBlock>
    );
  }

  return (
    <NewsList
      news={news}
      family={family}
      doctors={doctors}
      today={getToday()}
      page="/notebook"
      hasNames
    />
  );
}
