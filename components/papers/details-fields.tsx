"use client";

import type { Phrases } from "@/shared/phrases/phrases";
import { Field } from "@/components/ui/field";
import { isDateValid } from "@/components/papers/paper-review";
import { usePhrases } from "@/hooks/use-phrases";
import type { PaperReview } from "@/components/papers/paper-review";
import type { DoctorDetails } from "@/shared/schemas/paper";

type DetailsFieldsProps = {
  review: PaperReview;
  today: string;
  showsMissing: boolean;
  onChange: (change: Partial<PaperReview>) => void;
};

/** The date and who wrote the paper: a doctor for a prescription, or a lab for a report. */
export function DetailsFields({ review, today, showsMissing, onChange }: DetailsFieldsProps) {
  const { check } = usePhrases();
  const { doctor } = review;
  const createDoctorField = (key: keyof DoctorDetails, label: string, longest: number) => (
    <Field
      label={label}
      value={doctor[key]}
      maxLength={longest}
      autoComplete="off"
      onChange={(event) => onChange({ doctor: { ...doctor, [key]: event.target.value } })}
    />
  );

  return (
    <>
      <Field
        label={check.date}
        problem={showsMissing ? describeDateProblem(review.date, today, check) : null}
        type="date"
        value={review.date}
        max={today}
        onChange={(event) => onChange({ date: event.target.value })}
      />
      {review.type === "lab_report" ? (
        createDoctorField("hospital", check.labName, 160)
      ) : (
        <>
          {createDoctorField("name", check.doctorName, 120)}
          {createDoctorField("specialty", check.specialty, 120)}
          {createDoctorField("hospital", check.hospital, 160)}
          {createDoctorField("address", check.address, 300)}
          {createDoctorField("phone", check.phone, 60)}
        </>
      )}
    </>
  );
}

function describeDateProblem(date: string, today: string, check: Phrases["check"]) {
  if (isDateValid(date, today)) {
    return null;
  }

  return date === "" ? check.missing.date : check.problems.invalid_date;
}
