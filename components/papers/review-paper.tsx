"use client";

import { useState, useTransition } from "react";
import { DetailsFields } from "@/components/papers/details-fields";
import { MedicineFields } from "@/components/papers/medicine-fields";
import {
  createMedicine,
  createResult,
  findNextStep,
  findSameDoctors,
  getDoctorChoice,
  isDateValid,
  isMedicineFilled,
  isResultFilled,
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
import { SelectField } from "@/components/ui/select-field";
import { savePaper } from "@/server/papers/paper-actions";
import { describeTimes } from "@/shared/describe-times";
import { formatDate } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";
import { PAPER_TYPES, type PaperDraft } from "@/shared/schemas/paper";
import type { SavedDoctor } from "@/server/papers/get-papers";

const { check, papers } = phrases;

const DETAILS = "details";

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
  const [review, setReview] = useState(() => startReview(draft, people));
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [problem, setProblem] = useState<keyof typeof check.problems | null>(null);
  const [isSaving, startSaving] = useTransition();

  const isReport = review.type === "lab_report";
  const nextStep = findNextStep(review, doctors, today);
  const personName = people.find(({ id }) => id === review.personId)?.name ?? "";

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
    change({ medicines: [...review.medicines, medicine] });
    setOpenRow(medicine.id);
  }

  function addResult() {
    const result = createResult();
    change({ results: [...review.results, result] });
    setOpenRow(result.id);
  }

  function removeRow(changes: Partial<PaperReview>) {
    change(changes);
    setOpenRow(null);
  }

  function save() {
    startSaving(async () => {
      const paper = prepareToSave(review, doctors, recordId, problem === "already_saved");
      setProblem(await savePaper(paper));
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <h1 className="title">{draft ? check.title : check.typeTitle}</h1>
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
            patientName={review.patientName}
            people={people}
            personId={review.personId}
            onChoose={(personId) => change({ personId })}
          />
          <div>
            <EditableRow
              title={describeWriter(review, today)}
              detail={isReport ? "" : describeClinic(review)}
              isOpen={openRow === DETAILS}
              onOpen={() => setOpenRow(DETAILS)}
              onDone={() => {
                change({ detailsNeedCheck: !isDateValid(review.date, today) });
                setOpenRow(null);
              }}
              warning={review.detailsNeedCheck ? check.hardToRead : null}
              onConfirm={
                isDateValid(review.date, today)
                  ? () => change({ detailsNeedCheck: false })
                  : undefined
              }
            >
              <DetailsFields review={review} today={today} onChange={change} />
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
                  detail={describeMedicine(medicine)}
                  isOpen={openRow === medicine.id}
                  onOpen={() => setOpenRow(medicine.id)}
                  onDone={() => {
                    changeMedicine(medicine.id, { needsCheck: !isMedicineFilled(medicine) });
                    setOpenRow(null);
                  }}
                  onRemove={() =>
                    removeRow({
                      medicines: review.medicines.filter(({ id }) => id !== medicine.id),
                    })
                  }
                  warning={medicine.needsCheck ? check.hardToRead : null}
                  onConfirm={
                    isMedicineFilled(medicine)
                      ? () => changeMedicine(medicine.id, { needsCheck: false })
                      : undefined
                  }
                >
                  <MedicineFields
                    medicine={medicine}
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
                  onOpen={() => setOpenRow(result.id)}
                  onDone={() => {
                    changeResult(result.id, { needsCheck: !isResultFilled(result) });
                    setOpenRow(null);
                  }}
                  onRemove={() =>
                    removeRow({ results: review.results.filter(({ id }) => id !== result.id) })
                  }
                  warning={describeResultWarning(result)}
                  onConfirm={
                    isResultFilled(result)
                      ? () => changeResult(result.id, { needsCheck: false })
                      : undefined
                  }
                >
                  <ResultFields
                    result={result}
                    onChange={(changes) => changeResult(result.id, changes)}
                  />
                </EditableRow>
              ))}
          </div>
          <Button look="link" onClick={isReport ? addResult : addMedicine}>
            {isReport ? check.addResult : check.addMedicine}
          </Button>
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

    return problem === "already_saved" ? check.saveAgain : check.save(personName);
  }
}

type SameDoctorProps = {
  review: PaperReview;
  doctors: SavedDoctor[];
  onChange: (change: Partial<PaperReview>) => void;
};

/** Asks only when a saved doctor has the same name but isn't surely the same person. */
function SameDoctor({ review, doctors, onChange }: SameDoctorProps) {
  const sameDoctors = findSameDoctors(review.doctor, doctors);
  const isSure = getDoctorChoice({ ...review, doctorChoice: "" }, doctors) !== "";

  if (isSure) {
    return null;
  }

  return (
    <div className="py-3">
      <SelectField
        label={check.sameDoctor(review.doctor.name)}
        value={getDoctorChoice(review, doctors)}
        onChange={(event) => onChange({ doctorChoice: event.target.value })}
      >
        <option value="" disabled>
          {check.choose}
        </option>
        {sameDoctors.map(({ id, name, hospital }) => (
          <option key={id} value={id}>
            {check.yesDoctor([name, hospital].filter(Boolean).join(", "))}
          </option>
        ))}
        <option value="new">{check.differentDoctor}</option>
      </SelectField>
    </div>
  );
}

function describeWriter({ type, doctor, date }: PaperReview, today: string) {
  const writer =
    type === "lab_report" ? doctor.hospital || check.noLab : doctor.name || check.noDoctor;

  return `${writer}, ${date ? formatDate(date, today) : check.noDate}`;
}

function describeClinic({ doctor }: PaperReview) {
  return [doctor.specialty, doctor.hospital, doctor.address, doctor.phone]
    .filter(Boolean)
    .join(", ");
}

function describeMedicine(medicine: ReviewMedicine) {
  return [
    describeTimes(medicine),
    medicine.days && check.forDays(medicine.days),
    medicine.usedOn,
    medicine.purpose && phrases.medicines.for(medicine.purpose),
  ]
    .filter(Boolean)
    .join(", ");
}

function describeResultWarning(result: ReviewResult) {
  if (!result.needsCheck) {
    return null;
  }

  return result.kind === "" ? check.sugarKind : check.hardToRead;
}
