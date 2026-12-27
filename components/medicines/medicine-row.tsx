import type { ListedMedicine } from "@/shared/schemas/ask";

export type MedicineRowProps = Pick<ListedMedicine, "name" | "when" | "days" | "details"> & {
  otherDoctors?: string | null;
};

/** One saved medicine: its name, when to take it, and what the prescription says about it. */
export function MedicineRow({ name, when, days, details, otherDoctors }: MedicineRowProps) {
  const notes = [details, days].filter(Boolean).join(", ");

  return (
    <li className="yn-row block! min-h-0!">
      <div className="grid items-baseline gap-x-5 laptop:grid-cols-2">
        <p className="fact wrap-anywhere">{name}</p>
        <p className="body">{when}</p>
      </div>
      {notes && <p className="body yn-muted">{notes}</p>}
      {otherDoctors && <p className="body-strong">{otherDoctors}</p>}
    </li>
  );
}
