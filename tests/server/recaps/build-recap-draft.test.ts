import { expect, test } from "vitest";
import { buildRecapDraft, canSaveReading } from "@/server/recaps/build-recap-draft";

const EMPTY = { problems: [], readings: [] };
const BP = { kind: "bp", value: 124, value2: 78, unit: "mmHg", exactWords: "BP 124/78" } as const;

test("adds a clear reading that Sarvam missed", () => {
  const draft = buildRecapDraft("BP 124/78 இருந்துச்சு", EMPTY);

  expect(draft.readings).toMatchObject([{ ...BP, isMisheard: false }]);
  expect(draft.shouldOfferPlainNote).toBe(false);
});

test("does not add a reading twice", () => {
  const draft = buildRecapDraft("BP 124/78 இருந்துச்சு", { problems: [], readings: [BP] });

  expect(draft.readings).toHaveLength(1);
});

test.each(["BP 1350/85", "BP 78/124", "sugar 5000", "weight 900 kg"])(
  "shows %s as misheard, never saves it, and still offers a note",
  (text) => {
    const draft = buildRecapDraft(text, EMPTY);

    expect(draft.readings).toMatchObject([{ isMisheard: true }]);
    expect(draft.readings.some(canSaveReading)).toBe(false);
    expect(draft.shouldOfferPlainNote).toBe(true);
  },
);

test.each([EMPTY, null])("keeps the words as a note when nothing is found: %j", (reply) => {
  const text = "கோவிலுக்கு போனாங்க";

  expect(buildRecapDraft(text, reply)).toEqual({
    heardText: text,
    problems: [],
    readings: [],
    shouldOfferPlainNote: true,
  });
});

test("drops anything the text does not say", () => {
  const draft = buildRecapDraft("BP பாத்தாங்க, 124 இருந்துச்சு", {
    problems: [{ problem: "fever", exactWords: "காய்ச்சல்" }],
    readings: [BP, { ...BP, exactWords: "124 இருந்துச்சு" }],
  });

  expect(draft).toMatchObject({ problems: [], readings: [] });
});

test("keeps numbers spoken as words", () => {
  const exactWords = "நூத்தி இருபதுக்கு எண்பது";
  const reading = { ...BP, value: 120, value2: 80, exactWords };
  const draft = buildRecapDraft(`BP ${exactWords} இருந்துச்சு`, {
    problems: [],
    readings: [reading],
  });

  expect(draft.readings).toMatchObject([{ value: 120, isMisheard: false }]);
});
