type MedicineRowProps = { name: string; when: string; caution: string | null };

/** Shows confirmed medicines only, never an AI draft. */
export function MedicineRow({ name, when, caution }: MedicineRowProps) {
  return (
    <li className="yn-row block! min-h-0!">
      <span className="fact">{name}</span>
      <span className="body yn-muted">{when}</span>
      {caution && <div className="yn-caution body-strong mt-2">{caution}</div>}
    </li>
  );
}
