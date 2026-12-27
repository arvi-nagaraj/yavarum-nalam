import { MedicineRow } from "@/components/medicines/medicine-row";
import type { ListedMedicine } from "@/shared/schemas/ask";

type MedicineListProps = {
  medicines: ListedMedicine[];
  /** Level 3 when the list already has a heading above it. */
  headingLevel?: 2 | 3;
};

/**
 * Saved medicines only, never an AI draft. They are grouped by prescription, so the doctor, the
 * date and any caution show once for all the medicines they are about.
 */
export function MedicineList({ medicines, headingLevel = 2 }: MedicineListProps) {
  const Heading = `h${headingLevel}` as const;
  const groupKeys = [...new Set(medicines.map(getGroupKey))];

  return (
    <div className="flex flex-col gap-6">
      {groupKeys.map((groupKey) => {
        const group = medicines.filter((medicine) => getGroupKey(medicine) === groupKey);
        const [{ source, days, caution }] = group;
        const hasSameDays = group.every((medicine) => medicine.days === days);
        const heading = hasSameDays && days ? `${source}, ${days}` : source;

        return (
          <section key={groupKey} aria-label={heading}>
            <Heading className="body yn-muted wrap-anywhere">{heading}</Heading>
            {caution && <div className="yn-caution body-strong mt-2">{caution}</div>}
            <ul>
              {group.map((medicine) => (
                <MedicineRow
                  key={medicine.id}
                  {...medicine}
                  source={undefined}
                  // The heading already gives the prescription, and days that are the same for all.
                  days={hasSameDays ? null : medicine.days}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function getGroupKey({ source, caution }: ListedMedicine) {
  return `${source} ${caution ?? ""}`;
}
