type MedicineRowProps = {
  name: string;
  when: string;
  otherDoctors: string | null;
  caution: string | null;
};

/** Shows confirmed medicines only, never an AI draft. */
export function MedicineRow({ name, when, otherDoctors, caution }: MedicineRowProps) {
  return (
    <li className="yn-row block! min-h-0!">
      <span className="fact">{name}</span>
      <span className="body yn-muted">{when}</span>
      {otherDoctors && <span className="body-strong">{otherDoctors}</span>}
      {caution && <div className="yn-caution body-strong mt-2">{caution}</div>}
    </li>
  );
}
