// Turns Sarvam's reply into the draft that the check screen shows and the database keeps.

import { buildPaperDraft } from "@/server/papers/build-paper-draft";
import type { PaperMeaning } from "@/server/papers/understand-paper";
import type { PaperReply } from "@/server/sarvam/paper-fields";
import type { PaperDraft } from "@/shared/schemas/paper";

export function prepareReview(
  reply: PaperReply,
  meaning: PaperMeaning,
  today: string,
  isComplete: boolean,
): PaperDraft {
  const paper = buildPaperDraft(reply, today);
  const isUnclear = (field: string) => paper.unclearFields.includes(field);
  const isKnownType = paper.paperType === "prescription" || paper.paperType === "lab_report";
  // Sarvam gives the lab's name as the "hospital" of a report.
  const writer = paper.paperType === "lab_report" ? "hospital" : "name";

  return {
    type: isKnownType && paper.paperType ? (paper.paperType as PaperDraft["type"]) : "",
    patientName: paper.patientName ?? "",
    possiblePeople: meaning.possiblePeople,
    date: paper.date ?? "",
    nextVisit: paper.nextVisit ?? paper.nextVisitWritten ?? "",
    detailsNeedCheck:
      paper.dateNeedsCheck || isUnclear(`doctor.${writer}`) || !paper.doctor?.[writer],
    doctor: {
      name: paper.doctor?.name ?? "",
      specialty: paper.doctor?.specialty ?? "",
      hospital: paper.doctor?.hospital ?? "",
      address: paper.doctor?.address ?? "",
      phone: paper.doctor?.phone ?? "",
    },
    possibleDoctors: meaning.possibleDoctors,
    medicines: paper.medicines.map((medicine, row) => {
      const { times, food, days } = meaning.medicines[row];
      // Words that Sarvam couldn't make sense of must not disappear without anyone noticing.
      const hasUnclearWords =
        times.length === 0 ||
        Boolean(medicine.foodWritten && !food) ||
        Boolean(medicine.daysWritten && !days) ||
        ["times", "food", "days", "purpose", "where"].some((key) =>
          isUnclear(`medicines.${row}.${key}`),
        );

      return {
        name: medicine.name ?? "",
        strength: medicine.strength ?? "",
        times,
        timesWritten: medicine.timesWritten ?? "",
        food,
        days,
        purpose: medicine.purpose ?? "",
        usedOn: medicine.where ?? "",
        needsCheck: medicine.needsCheck || hasUnclearWords,
      };
    }),
    results: paper.results.map((result, row) => {
      const kind = meaning.testKinds[row];
      const isHardToRead = ["test", "value", "unit"].some((key) =>
        isUnclear(`results.${row}.${key}`),
      );

      return {
        label: result.test ?? "",
        value: result.value ?? "",
        unit: result.unit ?? "",
        kind,
        needsCheck: isHardToRead || kind === "" || !result.test || !result.value,
      };
    }),
    // A page Sarvam couldn't finish may be missing a medicine.
    shouldAskForClearerPhoto: paper.shouldAskForClearerPhoto || !isComplete,
  };
}
