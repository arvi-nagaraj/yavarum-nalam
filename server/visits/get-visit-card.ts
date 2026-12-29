// Collects what one doctor may want to see about one person. Every line is copied from what the
// family saved. Nothing here is written by Sarvam, and no value is judged.

import { getCalls } from "@/server/calls/get-calls";
import { getPersonDoctors } from "@/server/doctors/get-person-doctors";
import { formatValue, getTestName } from "@/server/health/describe-reading";
import { getReadings } from "@/server/health/get-readings";
import { describePrescribed } from "@/server/medicines/describe-medicine";
import { getMedicines, type PersonMedicine } from "@/server/medicines/get-medicines";
import { getPapers } from "@/server/papers/get-papers";
import { formatDate, getToday } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";
import { fill } from "@/shared/phrases/fill";
import { visitCardWords as words } from "@/shared/phrases/visit-card-words";
import type { Call } from "@/server/calls/get-calls";
import type { FamilyMember } from "@/server/family/get-family";

/** Enough to see a change, and a long history still fits on paper. */
const RESULTS_FOR_EACH_TEST = 3;

/** Null when the doctor is on none of this person's papers. */
export async function getVisitCard(person: FamilyMember, people: FamilyMember[], doctorId: string) {
  const [doctors, { saved }, medicines, calls, readings] = await Promise.all([
    getPersonDoctors(person.id),
    getPapers(person.id),
    getMedicines(person.id),
    getCalls(person.id),
    getReadings(person.id),
  ]);
  const doctor = doctors.find(({ id }) => id === doctorId);

  if (!doctor) {
    return null;
  }

  // Found by the paper, because two doctors can share a name.
  const own = saved.filter((paper) => paper.doctor_id === doctorId);
  const isOwn = (medicine: PersonMedicine) => own.some(({ id }) => id === medicine.record_id);
  const latestDate = own.find(({ type }) => type === "prescription")?.document_date ?? null;

  return {
    // The name on the prescriptions is the one the doctor knows.
    name: person.fullName ?? person.familyName,
    doctorName: doctor.name,
    // With the year, because a printed page may be kept.
    date: formatDate(getToday(), ""),
    toAsk: medicines
      .filter((medicine) => isOwn(medicine) && (!medicine.is_on_latest || isOver(medicine)))
      .map((medicine) => ({
        ...describeRow(medicine),
        question: describeQuestion(medicine, latestDate),
      })),
    latestDate: latestDate && format(latestDate),
    notes: calls
      .filter((call) => call.note && (!latestDate || call.called_on >= latestDate))
      .map((call) => describeNote(call, people)),
    latest: medicines
      .filter((medicine) => medicine.is_on_latest && isOwn(medicine))
      .map(describeRow),
    // What else was prescribed, so this doctor sees all of it.
    latestFromOthers: medicines
      .filter((medicine) => medicine.is_on_latest && !isOwn(medicine))
      .map(describeRow),
    // Another doctor's, so this one isn't asked about it, but should still know.
    notOnLatest: medicines
      .filter((medicine) => !medicine.is_on_latest && !isOwn(medicine))
      .map(describeRow),
    results: readings.map((group) => ({
      id: group[0].id,
      name: getTestName(group[0], phrases),
      values: group.slice(0, RESULTS_FOR_EACH_TEST).map((reading) => ({
        id: reading.id,
        value: formatValue(reading),
        date: format(reading.measured_on),
      })),
    })),
  };
}

export type VisitCard = NonNullable<Awaited<ReturnType<typeof getVisitCard>>>;
export type CardMedicine = VisitCard["latest"][number];

function describeRow(medicine: PersonMedicine) {
  const { name, when, details } = describePrescribed(medicine, phrases);

  return {
    id: medicine.id,
    name,
    when,
    details,
    source: fill(phrases.ask.source, {
      doctor: medicine.doctor_name ?? words.noDoctor,
      date: format(medicine.document_date),
    }),
    ended:
      isOver(medicine) && medicine.ends_on
        ? fill(words.ended, { endDate: format(medicine.ends_on) })
        : null,
  };
}

function describeQuestion(medicine: PersonMedicine, latestDate: string | null) {
  const { days, ends_on: endsOn, document_date: documentDate } = medicine;
  const date = format(documentDate);

  if (!medicine.is_on_latest) {
    return fill(words.leftOut, { date, latestDate: format(latestDate ?? documentDate) });
  }

  return fill(days === 1 ? words.oneDayOver : words.daysOver, {
    days: days ?? "",
    date,
    endDate: format(endsOn ?? documentDate),
  });
}

function describeNote(
  { id, note, caller_id: callerId, called_on: calledOn }: Call,
  people: FamilyMember[],
) {
  const caller = people.find((person) => person.id === callerId);

  return {
    id,
    text: fill(phrases.voice.quote, { text: note ?? "" }),
    // The family's own name for the caller, not the viewer's word. Someone who left isn't listed.
    source: caller
      ? fill(phrases.calls.noteFrom, { name: caller.familyName, date: format(calledOn) })
      : format(calledOn),
  };
}

function isOver({ days, ends_on: endsOn }: PersonMedicine) {
  return days !== null && endsOn !== null && endsOn < getToday();
}

function format(date: string) {
  return formatDate(date, getToday());
}
