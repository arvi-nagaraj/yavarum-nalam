import { getPhrases } from "@/server/language/get-phrases";

type PaperSavedProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Says that a paper was saved, above what it added. Checking one ends on this page. */
export async function PaperSaved({ searchParams }: PaperSavedProps) {
  const [{ papers }, { saved }] = await Promise.all([getPhrases(), searchParams]);

  return (
    saved === "yes" && (
      <p role="status" className="body-strong">
        {papers.savedTitle}
      </p>
    )
  );
}
