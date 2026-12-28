// What the medicine list and Ask both say about a saved medicine, so they never disagree.

import { describeDays, describeTimes } from "@/shared/describe-times";
import { formatDate } from "@/shared/format-date";
import { fill } from "@/shared/phrases/fill";
import { joinNames } from "@/shared/phrases/join-names";
import type { Phrases } from "@/shared/phrases/phrases";
import type { PersonMedicine } from "@/server/medicines/get-medicines";
import type { ListedMedicine } from "@/shared/schemas/ask";

type PrescribedMedicine = Pick<
  PersonMedicine,
  "id" | "name" | "strength" | "times" | "times_written" | "food" | "days" | "purpose" | "used_on"
>;

/** What one prescription says about a medicine, whether or not a newer one exists. */
export function describePrescribed(medicine: PrescribedMedicine, phrases: Phrases) {
  const { check, medicines: words } = phrases;
  const { days, purpose, used_on: usedOn } = medicine;

  return {
    name: [medicine.name, medicine.strength].filter(Boolean).join(" "),
    when: describeMedicineTimes(medicine, phrases),
    days: days ? describeDays(days, check) : null,
    details:
      [purpose && fill(words.for, { purpose }), usedOn && fill(words.usedOn, { place: usedOn })]
        .filter(Boolean)
        .join(" ") || null,
  };
}

/** One row of the list: the name, when to take it, and which prescription it is from. */
export function describeMedicine(
  medicine: PersonMedicine,
  all: PersonMedicine[],
  today: string,
  phrases: Phrases,
): ListedMedicine {
  const { check, language } = phrases;
  const prescribed = describePrescribed(medicine, phrases);
  const isOver = medicine.is_on_latest && isCourseOver(medicine, today);

  return {
    id: medicine.id,
    ...prescribed,
    source: fill(phrases.ask.source, {
      doctor: medicine.doctor_name ?? check.noDoctor,
      date: formatDate(medicine.document_date, today, language),
    }),
    // The caution already gives the days once they are over.
    days: isOver ? null : prescribed.days,
    otherDoctors: getOtherDoctors(medicine, all, phrases),
    caution: getCaution(medicine, today, phrases, { isUnderDoctor: true }),
  };
}

function describeMedicineTimes(
  { times, times_written, food }: PrescribedMedicine,
  phrases: Phrases,
) {
  return describeTimes({ times, timesWritten: times_written ?? "", food: food ?? "" }, phrases);
}

/** Null when the medicine is on the doctor's newest prescription and its days are not over. */
export function getCaution(
  medicine: PersonMedicine,
  today: string,
  phrases: Phrases,
  /** True where the doctor's name is already the heading, so it isn't said again. */
  { isUnderDoctor = false } = {},
) {
  const { answers, language, medicines: words } = phrases;
  const doctor = medicine.doctor_name ?? words.askUnknownDoctor;

  if (!medicine.is_on_latest) {
    return fill(answers.notOnLatest, { doctor });
  }

  if (medicine.days && medicine.ends_on && isCourseOver(medicine, today)) {
    const date = formatDate(medicine.ends_on, today, language);
    const doctorToAsk = isUnderDoctor ? words.askUnknownDoctor : doctor;

    return medicine.days === 1
      ? fill(words.oneDayOver, { date, doctor: doctorToAsk })
      : fill(words.daysOver, { days: medicine.days, date, doctor: doctorToAsk });
  }

  return null;
}

function isCourseOver({ days, ends_on: endsOn }: PersonMedicine, today: string) {
  return days !== null && endsOn !== null && endsOn < today;
}

/** The same medicine from two doctors is shown twice, because only a doctor can say which is right. */
function getOtherDoctors(medicine: PersonMedicine, all: PersonMedicine[], phrases: Phrases) {
  const { language, medicines: words } = phrases;
  const doctors = all
    // One paper can list a medicine twice, in two doses. That is not another prescription.
    .filter(
      (other) => other.record_id !== medicine.record_id && other.name_key === medicine.name_key,
    )
    .map((other) => other.doctor_name ?? words.unknownDoctor);

  return doctors.length > 0
    ? fill(words.alsoFrom, { doctors: joinNames(doctors, language) })
    : null;
}
