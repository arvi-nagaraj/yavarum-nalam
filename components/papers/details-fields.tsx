import { Field } from "@/components/ui/field";
import { phrases } from "@/shared/phrases/en";
import type { PaperReview } from "@/components/papers/paper-review";
import type { DoctorDetails } from "@/shared/schemas/paper";

const { check } = phrases;

type DetailsFieldsProps = {
  review: PaperReview;
  today: string;
  onChange: (change: Partial<PaperReview>) => void;
};

/** The date and who wrote the paper: a doctor for a prescription, or a lab for a report. */
export function DetailsFields({ review, today, onChange }: DetailsFieldsProps) {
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
