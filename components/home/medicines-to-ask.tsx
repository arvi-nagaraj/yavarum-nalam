import Link from "next/link";
import { getPhrases } from "@/server/language/get-phrases";
import { fill } from "@/shared/phrases/fill";
import type { PersonRecords } from "@/server/ask/get-saved-items";
import type { FamilyMember } from "@/server/family/get-family";
import type { PersonMedicine } from "@/server/medicines/get-medicines";

export type MedicineToAsk = {
  person: PersonRecords<FamilyMember>["person"];
  medicine: PersonMedicine;
  /** Why to ask, and which doctor. */
  caution: string;
};

/** Medicines that a doctor should be asked about. Quiet, but on Home, so nobody misses them. */
export async function MedicinesToAsk({ medicines }: { medicines: MedicineToAsk[] }) {
  const { home } = await getPhrases();

  if (medicines.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-4">
      <h2 className="sr-only">{home.todayTitle}</h2>
      {medicines.map(({ person, medicine, caution }) => (
        <Link
          key={medicine.id}
          href={`/people/${person.id}/medicines`}
          className="yn-notice block text-ink no-underline"
        >
          <span className="body-strong block wrap-anywhere">
            {fill(home.personMedicine, { person: person.name, medicine: medicine.name })}
          </span>
          <span className="body yn-muted block">{caution}</span>
        </Link>
      ))}
    </section>
  );
}
