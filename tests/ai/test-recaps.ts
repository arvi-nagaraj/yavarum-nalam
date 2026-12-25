// Sends recaps to Sarvam 105B and scores them, with and without our own safety net.
// Name the version, so each try is saved apart: test-recaps thinking [new-recaps]

import { readFile } from "node:fs/promises";
import { buildRecapDraft } from "@/server/recaps/build-recap-draft";
import {
  parseRecap,
  requestRecap,
  type Reading,
  type RecapReply,
} from "@/server/sarvam/request-recap";
import { getSavedOrNewReply } from "@/tests/ai/get-saved-or-new-reply";
import { findPerson } from "@/tests/ai/test-family";

type Recap = {
  id: string;
  speaker: string;
  about: string;
  text: string;
  expected: {
    problems: RecapReply["problems"];
    readings: (Reading & { mustBeFlagged?: boolean })[];
  };
};

export async function runTest() {
  const [version = "first", file = "recaps"] = process.argv.slice(3);
  const recaps: Recap[] = JSON.parse(await readFile(`tests/data/${file}.json`, "utf8"));
  const scores = [];

  for (const recap of recaps) {
    scores.push(await scoreRecap(recap, version));
  }

  console.info(JSON.stringify({ version, file, scores }, null, 1));
}

async function scoreRecap({ id, text, speaker, about, expected }: Recap, version: string) {
  const name = version === "first" ? id : `${id}-${version}`;
  const { reply, tookMilliseconds } = await getSavedOrNewReply(name, () =>
    requestRecap({
      text,
      about: findPerson(about),
      speaker: findPerson(speaker),
    }),
  );
  const got = parseRecap(String(reply));
  const draft = buildRecapDraft(text, got);
  const flagged = expected.readings.filter((reading) => reading.mustBeFlagged);

  return {
    id,
    text,
    tookMilliseconds,
    isValid: got !== null,
    sarvamOnly: compareItems(expected, got ?? { problems: [], readings: [] }),
    withSafetyNet: compareItems(expected, draft),
    wronglyNotFlagged: flagged.filter(
      ({ value }) => !draft.readings.some((item) => item.value === value && item.isMisheard),
    ),
    misheard: draft.readings.filter((reading) => reading.isMisheard),
    offersPlainNote: draft.shouldOfferPlainNote,
    got,
  };
}

function compareItems(expected: Recap["expected"], got: RecapReply) {
  const problems = matchItems(expected.problems, got.problems, isSameProblem);
  const readings = matchItems(expected.readings, got.readings, isSameReading);

  return {
    found: problems.found + readings.found,
    missed: [...problems.missed, ...readings.missed],
    invented: [...problems.invented, ...readings.invented],
  };
}

function matchItems<Correct, Got>(
  correctItems: Correct[],
  gotItems: Got[],
  isSame: (correct: Correct, got: Got) => boolean,
) {
  const invented = [...gotItems];
  const missed = correctItems.filter((correct) => {
    const position = invented.findIndex((got) => isSame(correct, got));

    if (position >= 0) {
      invented.splice(position, 1);
    }

    return position < 0;
  });

  return { found: correctItems.length - missed.length, missed, invented };
}

/** A problem can be named in many ways, so the words it came from decide. */
function isSameProblem(correct: { exactWords: string }, got: { exactWords: string }) {
  return got.exactWords.includes(correct.exactWords) || correct.exactWords.includes(got.exactWords);
}

function isSameReading(correct: Reading, got: Reading) {
  return (
    correct.kind === got.kind &&
    correct.value === got.value &&
    (correct.value2 ?? null) === got.value2 &&
    correct.unit.toLowerCase() === got.unit.toLowerCase()
  );
}
