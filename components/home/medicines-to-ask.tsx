import { RowLink } from "@/components/ui/row-link";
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

/** Medicines that a doctor should be asked about. */
export async function MedicinesToAsk({ medicines }: { medicines: MedicineToAsk[] }) {
  const { home } = await getPhrases();

  if (medicines.length === 0) {
    return null;
  }

  return (
    <section>
      <h2 className="body-strong yn-muted">{home.todayTitle}</h2>
      {medicines.map(({ person, medicine, caution }) => (
        <RowLink
          key={medicine.id}
          href={`/people/${person.id}/medicines`}
          title={fill(home.personMedicine, { person: person.name, medicine: medicine.name })}
          detail={caution}
        />
      ))}
    </section>
  );
}
