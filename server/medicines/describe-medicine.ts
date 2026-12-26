// What the medicine list and Ask both say about a saved medicine, so they never disagree.

import { describeTimes } from "@/shared/describe-times";
import { formatDate } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";
import type { PersonMedicine } from "@/server/medicines/get-medicines";

const { answers, check, medicines: words } = phrases;

export function describeMedicineTimes({ times, times_written, food }: PersonMedicine) {
  return describeTimes({ times, timesWritten: times_written ?? "", food: food ?? "" });
}

/** Null when the medicine is on the doctor's newest prescription and its days are not over. */
export function getCaution(medicine: PersonMedicine, today: string) {
  const doctor = medicine.doctor_name ?? words.askUnknownDoctor;

  if (!medicine.is_on_latest) {
    return answers.notOnLatest(doctor);
  }

  if (medicine.days && medicine.ends_on && medicine.ends_on < today) {
    return words.daysOver(medicine.days, formatDate(medicine.ends_on, today), doctor);
  }

  return null;
}

/** Where a medicine comes from, with the length the paper gives. The end is never worked out here. */
export function getSource(medicine: PersonMedicine, today: string) {
  const doctor = medicine.doctor_name ?? words.unknownDoctor;
  const date = formatDate(medicine.document_date, today);

  return medicine.days
    ? words.fromWithDays(doctor, date, check.forDays(String(medicine.days)))
    : words.from(doctor, date);
}

/** The same medicine from two doctors is shown twice, because only a doctor can say which is right. */
export function getOtherDoctors(medicine: PersonMedicine, all: PersonMedicine[]) {
  const doctors = all
    .filter((other) => other.id !== medicine.id && other.name_key === medicine.name_key)
    .map((other) => other.doctor_name ?? words.unknownDoctor);

  return doctors.length > 0 ? words.alsoFrom(new Intl.ListFormat("en").format(doctors)) : null;
}
