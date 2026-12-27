import type { ListedMedicine } from "@/shared/schemas/ask";

export type MedicineRowProps = Pick<ListedMedicine, "name" | "when" | "days" | "details"> & {
  otherDoctors?: string | null;
  /** Left out where a heading already names the prescription. */
  source?: string;
};

/** One saved medicine: its name, when to take it, and what the prescription says about it. */
export function MedicineRow({ name, when, days, details, otherDoctors, source }: MedicineRowProps) {
  // Each is its own sentence: "For BP. For 30 days".
  const daysSentence = days && days.charAt(0).toUpperCase() + days.slice(1);
  const notes = [details, daysSentence].filter(Boolean).join(" ");

  return (
    <li className="yn-row block! min-h-0!">
      <div className="grid items-baseline gap-x-5 laptop:grid-cols-2">
        <p className="fact wrap-anywhere">{name}</p>
        {when && <p className="body">{when}</p>}
      </div>
      {notes && <p className="body yn-muted">{notes}</p>}
      {source && <p className="small yn-muted wrap-anywhere">{source}</p>}
      {otherDoctors && <p className="body-strong">{otherDoctors}</p>}
    </li>
  );
}
