"use client";

import type { Phrases } from "@/shared/phrases/phrases";
import { useEffect, useRef, useState, useTransition } from "react";
import { namePaper } from "@/components/papers/describe-paper";
import { DetailsFields } from "@/components/papers/details-fields";
import { MedicineFields } from "@/components/papers/medicine-fields";
import {
  DETAILS_ROW,
  createMedicine,
  createResult,
  findNextStep,
  findSameDoctors,
  getDoctorChoice,
  isDateValid,
  isMedicineFilled,
  isResultFilled,
  isRowFilled,
  prepareToSave,
  startReview,
  type PaperReview,
  type PersonChoice,
  type ReviewMedicine,
  type ReviewResult,
} from "@/components/papers/paper-review";
import { ResultFields } from "@/components/papers/result-fields";
import { WhosePaper } from "@/components/papers/whose-paper";
import { Button } from "@/components/ui/button";
import { EditableRow } from "@/components/ui/editable-row";
import { IconButton } from "@/components/ui/icon-button";
import { SelectField } from "@/components/ui/select-field";
import { savePaper } from "@/server/papers/paper-actions";
import { describeDays, describeTimes } from "@/shared/describe-times";
import { formatDate, formatWrittenDate } from "@/shared/format-date";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import { PAPER_TYPES, type PaperDraft } from "@/shared/schemas/paper";
import type { SavedDoctor } from "@/server/papers/get-papers";

type ReviewPaperProps = {
  recordId: string;
  /** Null when Sarvam couldn't read the paper, or someone chose to type it in. */
  draft: PaperDraft | null;
  people: PersonChoice[];
  doctors: SavedDoctor[];
  today: string;
};

/** Everything here can be corrected, and nothing is saved until the button is tapped. */
export function ReviewPaper({ recordId, draft, people, doctors, today }: ReviewPaperProps) {
  const phrases = usePhrases();
  const { check, papers } = phrases;
  const [review, setReview] = useState(() => startReview(draft, people));
  const [openRow, setOpenRow] = useState<string | null>(null);
  // Counts the taps, so each one moves to the missing box again.
  const [missingTaps, setMissingTaps] = useState(0);
  const element = useRef<HTMLDivElement>(null);
  const [problem, setProblem] = useState<keyof typeof check.problems | null>(null);
  const [isSaving, startSaving] = useTransition();

  const isReport = review.type === "lab_report";
  const nextStep = findNextStep(review, doctors, today, phrases);
  const personName = people.find(({ id }) => id === review.personId)?.name ?? "";

  const hardToRead = fill(check.hardToRead, { paper: namePaper(review.type, phrases) });
  const showsMissing = missingTaps > 0;

  useEffect(() => {
    if (missingTaps > 0) {
      element.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
    }
  }, [missingTaps]);

  /** A row with something missing stays open, so an empty one is never left in the list. */
  function moveToRow(rowId: string | null) {
    if (openRow && !isRowFilled(review, openRow, today)) {
      setMissingTaps(missingTaps + 1);
      return false;
    }

    setMissingTaps(0);
    setOpenRow(rowId);
    return true;
  }

  function change(changes: Partial<PaperReview>) {
    setProblem(null);
    setReview((current) => ({ ...current, ...changes }));
  }

  function changeMedicine(id: string, changes: Partial<ReviewMedicine>) {
    change({
      medicines: review.medicines.map((medicine) =>
        medicine.id === id ? { ...medicine, ...changes } : medicine,
      ),
    });
  }

  function changeResult(id: string, changes: Partial<ReviewResult>) {
    change({
      results: review.results.map((result) =>
        result.id === id ? { ...result, ...changes } : result,
      ),
    });
  }

  function addMedicine() {
    const medicine = createMedicine();

    if (moveToRow(medicine.id)) {
      change({ medicines: [...review.medicines, medicine] });
    }
  }

  function addResult() {
    const result = createResult();

    if (moveToRow(result.id)) {
      change({ results: [...review.results, result] });
    }
  }

  function removeRow(changes: Partial<PaperReview>) {
    change(changes);
    setMissingTaps(0);
    setOpenRow(null);
  }

  function save() {
    startSaving(async () => {
      const paper = prepareToSave(review, doctors, recordId, problem === "already_saved");
      setProblem(await savePaper(paper));
    });
  }

  return (
    <div ref={element} className="flex flex-1 flex-col gap-4">
      <div className="yn-group">
        <h1 className="title">{draft ? check.title : check.typeTitle}</h1>
        {draft && (
          <p className="body yn-muted">
            {fill(check.readByAi, { paper: namePaper(draft.type, phrases) })}
          </p>
        )}
      </div>
      {draft?.shouldAskForClearerPhoto && (
        <div className="yn-caution body-strong">{check.clearerPhoto}</div>
      )}
      {draft?.type === "" && review.type === "" && <p className="body">{check.notAPaper}</p>}
      {draft?.type ? null : (
        <SelectField
          label={check.whatIsIt}
          value={review.type}
          onChange={(event) => change({ type: event.target.value as PaperReview["type"] })}
        >
          <option value="" disabled>
            {check.choose}
          </option>
          {PAPER_TYPES.map((type) => (
            <option key={type} value={type}>
              {papers.types[type]}
            </option>
          ))}
        </SelectField>
      )}
      {review.type !== "" && (
        <>
          <WhosePaper
            review={review}
            people={people}
            onChoose={(personId) => change({ personId })}
          />
          <div>
            <EditableRow
              title={describeWriter(review, today, phrases)}
              detail={isReport ? "" : describeClinic(review)}
              isOpen={openRow === DETAILS_ROW}
              onOpen={() => moveToRow(DETAILS_ROW)}
              onDone={() => {
                if (moveToRow(null)) {
                  change({ detailsNeedCheck: false });
                }
              }}
              warning={review.detailsNeedCheck ? hardToRead : null}
              onConfirm={
                isDateValid(review.date, today)
                  ? () => change({ detailsNeedCheck: false })
                  : undefined
              }
            >
              <DetailsFields
                review={review}
                today={today}
                showsMissing={showsMissing}
                onChange={change}
              />
            </EditableRow>
            {!isReport && <SameDoctor review={review} doctors={doctors} onChange={change} />}
            {!isReport &&
              review.medicines.map((medicine) => (
                <EditableRow
                  key={medicine.id}
                  title={
                    [medicine.name, medicine.strength].filter(Boolean).join(" ") ||
                    check.newMedicine
                  }
                  detail={describeMedicine(medicine, phrases)}
                  isOpen={openRow === medicine.id}
                  onOpen={() => moveToRow(medicine.id)}
                  onDone={() => {
                    if (moveToRow(null)) {
                      changeMedicine(medicine.id, { needsCheck: false });
                    }
                  }}
                  onRemove={() =>
                    removeRow({
                      medicines: review.medicines.filter(({ id }) => id !== medicine.id),
                    })
                  }
                  warning={medicine.needsCheck ? hardToRead : null}
                  onConfirm={
                    isMedicineFilled(medicine)
                      ? () => changeMedicine(medicine.id, { needsCheck: false })
                      : undefined
                  }
                >
                  <MedicineFields
                    medicine={medicine}
                    showsMissing={showsMissing}
                    onChange={(changes) => changeMedicine(medicine.id, changes)}
                  />
                </EditableRow>
              ))}
            {isReport &&
              review.results.map((result) => (
                <EditableRow
                  key={result.id}
                  title={result.label || check.newResult}
                  detail={[result.value, result.unit].filter(Boolean).join(" ")}
                  isDetailMain
                  isOpen={openRow === result.id}
                  onOpen={() => moveToRow(result.id)}
                  onDone={() => {
                    if (moveToRow(null)) {
                      changeResult(result.id, { needsCheck: false });
                    }
                  }}
                  onRemove={() =>
                    removeRow({ results: review.results.filter(({ id }) => id !== result.id) })
                  }
                  warning={describeResultWarning(result, phrases)}
                  onConfirm={
                    isResultFilled(result)
                      ? () => changeResult(result.id, { needsCheck: false })
                      : undefined
                  }
                >
                  <ResultFields
                    result={result}
                    showsMissing={showsMissing}
                    onChange={(changes) => changeResult(result.id, changes)}
                  />
                </EditableRow>
              ))}
          </div>
          <IconButton
            icon="add"
            label={isReport ? check.addResult : check.addMedicine}
            onClick={isReport ? addResult : addMedicine}
          />
          {draft?.nextVisit && !isReport && (
            <p className="body">
              {fill(check.nextVisit, {
                date: formatWrittenDate(draft.nextVisit, today, phrases.language),
              })}
            </p>
          )}
        </>
      )}
      <div className="yn-foot">
        {problem && (
          <p role="alert" className="body-strong">
            {check.problems[problem]}
          </p>
        )}
        <Button isWide disabled={nextStep !== null || openRow !== null || isSaving} onClick={save}>
          {getSaveWords()}
        </Button>
      </div>
    </div>
  );

  function getSaveWords() {
    if (isSaving) {
      return check.saving;
    }

    if (openRow) {
      return check.first.done;
    }

    if (nextStep) {
      return nextStep;
    }

    return problem === "already_saved" ? check.saveAgain : fill(check.save, { name: personName });
  }
}

type SameDoctorProps = {
  review: PaperReview;
  doctors: SavedDoctor[];
  onChange: (change: Partial<PaperReview>) => void;
};

/** Asks only when a saved doctor has the same name but isn't surely the same person. */
function SameDoctor({ review, doctors, onChange }: SameDoctorProps) {
  const { check } = usePhrases();
  const sameDoctors = findSameDoctors(review, doctors);
  const isSure = getDoctorChoice({ ...review, doctorChoice: "" }, doctors) !== "";

  if (isSure) {
    return null;
  }

  return (
    <div className="py-3">
      <SelectField
        label={fill(check.sameDoctor, { name: review.doctor.name })}
        value={getDoctorChoice(review, doctors)}
        onChange={(event) => onChange({ doctorChoice: event.target.value })}
      >
        <option value="" disabled>
          {check.choose}
        </option>
        {sameDoctors.map(({ id, name, hospital }) => (
          <option key={id} value={id}>
            {fill(check.yesDoctor, { name: [name, hospital].filter(Boolean).join(", ") })}
          </option>
        ))}
        <option value="new">{check.differentDoctor}</option>
      </SelectField>
    </div>
  );
}

function describeWriter({ type, doctor, date }: PaperReview, today: string, phrases: Phrases) {
  const { check, language } = phrases;
  const writer =
    type === "lab_report" ? doctor.hospital || check.noLab : doctor.name || check.noDoctor;

  return `${writer}, ${date ? formatDate(date, today, language) : check.noDate}`;
}

function describeClinic({ doctor }: PaperReview) {
  return [doctor.specialty, doctor.hospital, doctor.address, doctor.phone]
    .filter(Boolean)
    .join(", ");
}

function describeMedicine(medicine: ReviewMedicine, phrases: Phrases) {
  return [
    describeTimes(medicine, phrases),
    medicine.days && describeDays(medicine.days, phrases.check),
    medicine.usedOn,
    medicine.purpose && fill(phrases.medicines.for, { purpose: medicine.purpose }),
  ]
    .filter(Boolean)
    .join(", ");
}

function describeResultWarning(result: ReviewResult, { check, papers }: Phrases) {
  if (!result.needsCheck) {
    return null;
  }

  return result.kind === ""
    ? check.sugarKind
    : fill(check.hardToRead, { paper: papers.names.lab_report });
}
