import { Icon } from "@/components/ui/icon";
import { KolamMark } from "@/components/ui/kolam-mark";
import { fill } from "@/shared/phrases/fill";
import {
  visitCardExample as example,
  visitCardWords as words,
} from "@/shared/phrases/visit-card-words";

/** The top of a doctor's card, for a made-up person. In English, as every doctor's card is. */
export function VisitCardExample() {
  const { name, doctor, date, medicineToAsk, noticed, noticedBy, medicines, medicineFromOther } =
    example;

  return (
    <div
      lang="en"
      className="yn-play-paper yn-card flex w-auto! flex-col gap-4 self-stretch p-5! laptop:p-6!"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="fact">{name}</h3>
          <p className="small yn-muted">{fill(words.forDoctor, { doctor, date })}</p>
        </div>
        {/* Only a picture of the real card's button, so it isn't green and can't be tapped. */}
        <span className="yn-muted flex-none">
          <Icon name="print" />
        </span>
      </div>
      <div>
        <h4 className="small yn-muted">{fill(words.toAsk, { doctor })}</h4>
        <p className="body-strong">{medicineToAsk.name}</p>
        <p className="body">{fill(words.leftOut, medicineToAsk)}</p>
      </div>
      <div>
        <h4 className="small yn-muted">{words.noticed}</h4>
        <p className="body">
          {noticed} <span className="small yn-muted">{noticedBy}</span>
        </p>
      </div>
      <div>
        <h4 className="small yn-muted">{words.latest}</h4>
        <ul className="flex flex-col gap-2">
          {medicines.map((medicine) => (
            <li key={medicine.name}>
              <p className="body-strong">{medicine.name}</p>
              <p className="body">{medicine.when}</p>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h4 className="small yn-muted">{words.latestFromOthers}</h4>
        <p className="body-strong">{medicineFromOther.name}</p>
        <p className="body">{medicineFromOther.when}</p>
        <p className="small yn-muted">{medicineFromOther.source}</p>
      </div>
      <div className="flex items-center gap-3 border-t border-line pt-4">
        <span className="flex-none text-action">
          <KolamMark size={28} />
        </span>
        <p className="small yn-muted">{words.origin}</p>
      </div>
    </div>
  );
}
