// Turns Sarvam's reply into the draft that the check screen shows and the database keeps.

import { buildPaperDraft } from "@/server/papers/build-paper-draft";
import { readTestKind } from "@/server/papers/read-test-kind";
import type { PaperReply } from "@/server/sarvam/paper-fields";
import type { PaperDraft } from "@/shared/schemas/paper";

export function prepareReview(reply: PaperReply, today: string, isComplete: boolean): PaperDraft {
  const paper = buildPaperDraft(reply, today);
  const isUnclear = (field: string) => paper.unclearFields.includes(field);
  const isKnownType = paper.paperType === "prescription" || paper.paperType === "lab_report";
  // Sarvam gives the lab's name as the "hospital" of a report.
  const writer = paper.paperType === "lab_report" ? "hospital" : "name";

  return {
    type: isKnownType && paper.paperType ? (paper.paperType as PaperDraft["type"]) : "",
    patientName: paper.patientName ?? "",
    date: paper.date ?? "",
    detailsNeedCheck:
      paper.dateNeedsCheck || isUnclear(`doctor.${writer}`) || !paper.doctor?.[writer],
    doctor: {
      name: paper.doctor?.name ?? "",
      specialty: paper.doctor?.specialty ?? "",
      hospital: paper.doctor?.hospital ?? "",
      address: paper.doctor?.address ?? "",
      phone: paper.doctor?.phone ?? "",
    },
    medicines: paper.medicines.map((medicine, row) => {
      const food = readFood(medicine.food);
      const hasUnclearWords =
        (medicine.food !== null && food === "") ||
        ["food", "days", "purpose", "where"].some((key) => isUnclear(`medicines.${row}.${key}`));

      return {
        name: medicine.name ?? "",
        strength: medicine.strength ?? "",
        times: medicine.times,
        timesWritten: medicine.timesWritten ?? "",
        food,
        // More than 999 days is a misreading.
        days: medicine.days && medicine.days < 1000 ? String(medicine.days) : "",
        purpose: medicine.purpose ?? "",
        usedOn: medicine.where ?? "",
        needsCheck: medicine.needsCheck || medicine.timesNeedCheck || hasUnclearWords,
      };
    }),
    results: paper.results.map((result, row) => {
      const kind = readTestKind(result.test ?? "");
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

/** Anything else, such as "empty stomach", is left for the person to choose. */
function readFood(written: string | null) {
  const match = /^\s*(before|after|with)\s+(food|meals?)\s*\.?\s*$/i.exec(written ?? "");

  return (match?.[1].toLowerCase() ?? "") as "before" | "after" | "with" | "";
}
