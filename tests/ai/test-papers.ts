// Reads every test paper with Sarvam and scores it. Papers already saved are not paid for again.
// Name papers to run only those: test-papers printed-1-paati-october --fresh

import { readFile } from "node:fs/promises";
import { readPaper } from "@/server/sarvam/read-paper";
import { getSavedOrNewReply } from "@/tests/ai/get-saved-or-new-reply";
import { scorePaper } from "@/tests/ai/score-paper";
import papers from "@/tests/data/papers.json";
import type { FieldScore } from "@/tests/ai/score-paper";

const PDF_REPORT = "papers/report-2-paati-december-28.pdf";
const PDF_SAME_AS = "report-2-paati-december-28";

export async function runTest() {
  const wrongFields: object[] = [];
  const summary: object[] = [];
  const pdfReport = papers
    .filter((paper) => paper.id === PDF_SAME_AS)
    .map((paper) => ({ ...paper, id: `${paper.id}-pdf`, file: PDF_REPORT }));

  const chosenIds = process.argv.slice(3).filter((argument) => !argument.startsWith("--"));
  const chosenPapers = [...papers, ...pdfReport].filter(
    (paper) => chosenIds.length === 0 || chosenIds.includes(paper.id),
  );

  for (const paper of chosenPapers) {
    // A failure stops the run: with no credit left, sending the rest would be pointless.
    const { reply, tookMilliseconds } = await getSavedOrNewReply(paper.id, () =>
      sendPaper(paper.file),
    );
    const { fields, draft } = scorePaper(paper.expected, reply);
    const medicines = countRows(fields, "medicines", ["name", "strength"]);
    const results = countRows(fields, "results", ["value", "unit"]);
    const wrong = fields.filter((field) => !field.isRight);

    summary.push({
      paper: paper.id,
      medicines: `${medicines.right} of ${medicines.total}`,
      results: `${results.right} of ${results.total}`,
      fields: `${fields.length - wrong.length} of ${fields.length}`,
      wrong: wrong.length,
      asksForClearerPhoto: draft.shouldAskForClearerPhoto,
      dateBlocksSaving: draft.dateNeedsCheck,
      seconds: Number((tookMilliseconds / 1000).toFixed(1)),
      lowestConfidenceWhenRight: Math.min(
        ...fields.filter((field) => field.isRight && field.read).map((field) => field.confidence),
      ),
    });
    wrongFields.push(...wrong.map((field) => ({ paper: paper.id, ...field })));
  }

  console.table(summary);
  console.info("Every wrong or empty value. isMarked means a person is asked to check it.");
  console.table(wrongFields);
}

async function sendPaper(file: string) {
  const type = file.endsWith(".pdf") ? "application/pdf" : "image/jpeg";
  const contents = await readFile(`tests/data/${file}`);

  // The real file name would tell Sarvam what the paper is.
  const fileName = file.endsWith(".pdf") ? "paper.pdf" : "paper.jpg";

  const { reply } = await readPaper(new Blob([new Uint8Array(contents)], { type }), fileName);

  return reply;
}

function countRows(fields: FieldScore[], table: string, keys: string[]) {
  const names = fields.filter((field) => field.field.startsWith(`${table}.`));
  const rows = Object.values(Object.groupBy(names, (field) => field.field.split(".")[1]));
  const right = rows.filter((row) =>
    row?.every((field) => field.isRight || !keys.includes(field.field.split(".")[2])),
  );

  return { right: right.length, total: rows.length };
}
