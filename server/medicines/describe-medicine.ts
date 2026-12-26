// What the medicine list and Ask both say about a saved medicine, so they never disagree.

import { describeTimes } from "@/shared/describe-times";
import { formatDate } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";
import type { PersonMedicine } from "@/server/medicines/get-medicines";
import type { ListedMedicine } from "@/shared/schemas/ask";

const { answers, check, medicines: words } = phrases;

/** One row of the list: the name, when to take it, and which prescription it is from. */
export function describeMedicine(
  medicine: PersonMedicine,
  all: PersonMedicine[],
  today: string,
): ListedMedicine {
  const { days, purpose, used_on: usedOn } = medicine;
  const isOver = medicine.is_on_latest && isCourseOver(medicine, today);

  return {
    id: medicine.id,
    name: [medicine.name, medicine.strength].filter(Boolean).join(" "),
    when: describeMedicineTimes(medicine),
    source: phrases.ask.source(
      medicine.doctor_name ?? check.noDoctor,
      formatDate(medicine.document_date, today),
    ),
    // The caution already gives the days once they are over.
    days: days && !isOver ? check.forDays(String(days)) : null,
    details:
      [purpose && words.for(purpose), usedOn && words.usedOn(usedOn)].filter(Boolean).join(" ") ||
      null,
    otherDoctors: getOtherDoctors(medicine, all),
    caution: getCaution(medicine, today),
  };
}

function describeMedicineTimes({ times, times_written, food }: PersonMedicine) {
  return describeTimes({ times, timesWritten: times_written ?? "", food: food ?? "" });
}

/** Null when the medicine is on the doctor's newest prescription and its days are not over. */
export function getCaution(medicine: PersonMedicine, today: string) {
  const doctor = medicine.doctor_name ?? words.askUnknownDoctor;

  if (!medicine.is_on_latest) {
    return answers.notOnLatest(doctor);
  }

  if (medicine.days && medicine.ends_on && isCourseOver(medicine, today)) {
    return words.daysOver(medicine.days, formatDate(medicine.ends_on, today), doctor);
  }

  return null;
}

function isCourseOver({ days, ends_on: endsOn }: PersonMedicine, today: string) {
  return days !== null && endsOn !== null && endsOn < today;
}

/** The same medicine from two doctors is shown twice, because only a doctor can say which is right. */
function getOtherDoctors(medicine: PersonMedicine, all: PersonMedicine[]) {
  const doctors = all
    .filter((other) => other.id !== medicine.id && other.name_key === medicine.name_key)
    .map((other) => other.doctor_name ?? words.unknownDoctor);

  return doctors.length > 0 ? words.alsoFrom(new Intl.ListFormat("en").format(doctors)) : null;
}
