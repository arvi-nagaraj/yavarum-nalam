import type { ListedMedicine } from "@/shared/schemas/ask";

export type MedicineRowProps = Pick<ListedMedicine, "name" | "when" | "days" | "details"> & {
  otherDoctors?: string | null;
  /** Left out where a heading already names the prescription. */
  source?: string;
};

/** One saved medicine: its name, when to take it, and what the prescription says about it. */
export function MedicineRow({ name, when, days, details, otherDoctors, source }: MedicineRowProps) {
  // Each is its own sentence: "After food. For BP. For 30 days".
  const daysSentence = days && days.charAt(0).toUpperCase() + days.slice(1);
  const notes = [when && details ? `${when}.` : when, details, daysSentence]
    .filter(Boolean)
    .join(" ");

  return (
    <li
      className={`grid gap-x-5 py-2 laptop:items-baseline ${source ? "laptop:grid-cols-[220px_minmax(0,1fr)_minmax(0,190px)]" : "laptop:grid-cols-[220px_minmax(0,1fr)]"}`}
    >
      <p className="body-strong wrap-anywhere">{name}</p>
      <div className="small">
        {notes && <p>{notes}</p>}
        {otherDoctors && <p className="font-medium">{otherDoctors}</p>}
      </div>
      {source && <p className="small yn-muted wrap-anywhere laptop:text-right">{source}</p>}
    </li>
  );
}
