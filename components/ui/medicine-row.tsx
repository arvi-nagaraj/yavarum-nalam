type MedicineRowProps = {
  name: string;
  answerLine: string;
  otherDoctors: string | null;
  caution: string | null;
};

/** Shows confirmed medicines only, never an AI draft. */
export function MedicineRow({ name, answerLine, otherDoctors, caution }: MedicineRowProps) {
  return (
    <li className="yn-row block! min-h-0!">
      <span className="fact">{name}</span>
      <span className="body yn-muted">{answerLine}</span>
      {otherDoctors && <span className="body-strong">{otherDoctors}</span>}
      {caution && <div className="yn-caution body-strong mt-2">{caution}</div>}
    </li>
  );
}
