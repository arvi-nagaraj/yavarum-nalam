import {
  describeMedicineTimes,
  getCaution,
  getOtherDoctors,
  getSource,
} from "@/server/medicines/describe-medicine";
import { phrases } from "@/shared/phrases/en";
import type { PersonMedicine } from "@/server/medicines/get-medicines";

const { medicines: words } = phrases;

type MedicineDetailsProps = { medicine: PersonMedicine; all: PersonMedicine[]; today: string };

/** Shows a saved medicine only, never an AI draft. */
export function MedicineDetails({ medicine, all, today }: MedicineDetailsProps) {
  const caution = getCaution(medicine, today);
  const otherDoctors = getOtherDoctors(medicine, all);
  const details = [
    medicine.purpose && words.for(medicine.purpose),
    medicine.used_on && words.usedOn(medicine.used_on),
    getSource(medicine, today),
  ].filter(Boolean);

  return (
    <li className="yn-row block! min-h-0!">
      <p className="fact wrap-anywhere">
        {medicine.name} {medicine.strength}
      </p>
      <p className="body-strong yn-when">{describeMedicineTimes(medicine)}</p>
      <p className="body yn-muted">{details.join(" ")}</p>
      {otherDoctors && <p className="body-strong">{otherDoctors}</p>}
      {caution && <div className="yn-caution body-strong mt-2">{caution}</div>}
    </li>
  );
}
