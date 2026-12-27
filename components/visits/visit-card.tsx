import type { ReactNode } from "react";
import { KolamMark } from "@/components/ui/kolam-mark";
import { fill } from "@/shared/phrases/fill";
import { visitCardWords as words } from "@/shared/phrases/visit-card-words";
import type { CardMedicine, VisitCard as Card } from "@/server/visits/get-visit-card";

/** One page for the doctor, on a phone or on paper. A part with nothing in it is left out. */
export function VisitCard({ card }: { card: Card }) {
  const { name, doctorName, date, toAsk, latestDate, notes, latest, notOnLatest, results } = card;

  return (
    <article lang="en" className="flex flex-col gap-5">
      <header>
        <h1 className="title wrap-anywhere">{name}</h1>
        <p className="body yn-muted">{fill(words.forDoctor, { doctor: doctorName, date })}</p>
      </header>
      {toAsk.length > 0 && (
        <CardPart title={words.toAsk}>
          {toAsk.map((medicine) => (
            <li key={medicine.id} className="break-inside-avoid">
              <p className="fact wrap-anywhere">{medicine.name}</p>
              <p className="body">{medicine.question}</p>
            </li>
          ))}
        </CardPart>
      )}
      {notes.length > 0 && (
        <CardPart
          title={latestDate ? fill(words.noticedSince, { date: latestDate }) : words.noticed}
        >
          {notes.map(({ id, text, source }) => (
            <li key={id} className="break-inside-avoid">
              {/* In whatever language it was written. */}
              <p className="body wrap-anywhere" lang="">
                {text}
              </p>
              <p className="small yn-muted">{source}</p>
            </li>
          ))}
        </CardPart>
      )}
      {latest.length > 0 && <MedicinePart title={words.latest} medicines={latest} />}
      {notOnLatest.length > 0 && <MedicinePart title={words.notOnLatest} medicines={notOnLatest} />}
      {results.length > 0 && (
        <CardPart title={words.results}>
          {results.map((test) => (
            <li key={test.id} className={ROW}>
              <p className={`body ${ROW_NAME}`}>{test.name}</p>
              {test.values.map(({ id, value, date: measuredOn }) => (
                <p
                  key={id}
                  className="flex items-baseline justify-between gap-3 laptop:block print:block"
                >
                  <span className="fact wrap-anywhere">{value}</span>{" "}
                  <span className="small yn-muted laptop:block print:block">{measuredOn}</span>
                </p>
              ))}
            </li>
          ))}
        </CardPart>
      )}
      <footer className="flex break-inside-avoid items-center gap-3 border-t border-line pt-4">
        <span className="flex-none text-action">
          <KolamMark size={32} />
        </span>
        <p className="small yn-muted">{words.origin}</p>
      </footer>
    </article>
  );
}

// Side by side on a laptop and on paper, and under each other on a phone.
const ROW =
  "break-inside-avoid laptop:grid laptop:grid-cols-5 laptop:gap-4 print:grid print:grid-cols-5 print:gap-4";
const ROW_NAME = "laptop:col-span-2 print:col-span-2 wrap-anywhere";

function CardPart({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t border-line pt-4">
      <h2 className="body-strong yn-muted break-after-avoid">{title}</h2>
      <ul className="flex flex-col gap-4">{children}</ul>
    </section>
  );
}

function MedicinePart({ title, medicines }: { title: string; medicines: CardMedicine[] }) {
  return (
    <CardPart title={title}>
      {medicines.map(({ id, name, when, details, source, ended }) => (
        <li key={id} className={ROW}>
          <p className={`fact ${ROW_NAME}`}>{name}</p>
          <p className="body">{when}</p>
          <p className="body wrap-anywhere">{details}</p>
          <p className="small yn-muted wrap-anywhere">
            {source}
            {ended && <span className="block">{ended}</span>}
          </p>
        </li>
      ))}
    </CardPart>
  );
}
