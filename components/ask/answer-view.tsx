import { MedicineRow } from "@/components/ui/medicine-row";
import { Message } from "@/components/ui/message";
import { ResultRow } from "@/components/ui/result-row";
import { phrases } from "@/shared/phrases/en";
import type { AskAnswer } from "@/shared/schemas/ask";

export function AnswerView({ answer }: { answer: AskAnswer }) {
  if (answer.kind === "message") {
    return (
      <Message title={answer.title} text={answer.text}>
        {answer.phoneNumbers.map(({ label, phoneNumber }) => (
          <a key={phoneNumber} href={`tel:${phoneNumber}`} className="yn-row w-full">
            <span className="body-strong">{label}</span>
            <span className="number text-action">{phoneNumber}</span>
          </a>
        ))}
      </Message>
    );
  }

  if (answer.kind === "results") {
    return (
      <section>
        <h2 className="body-strong yn-muted">{answer.title}</h2>
        <ul>
          {answer.results.map(({ id, ...result }) => (
            <ResultRow key={id} {...result} />
          ))}
        </ul>
      </section>
    );
  }

  return (
    <div className="grid gap-5 laptop:grid-cols-2 laptop:gap-7">
      <section>
        <h2 className="body-strong yn-muted">{answer.title}</h2>
        <ul>
          {answer.medicines.map(({ id, ...medicine }) => (
            <MedicineRow key={id} {...medicine} />
          ))}
        </ul>
      </section>
      {answer.sources.length > 0 && (
        <section className="yn-group">
          <h2 className="body-strong yn-muted">{phrases.ask.sourcesTitle}</h2>
          <ul>
            {answer.sources.map((source) => (
              <li key={source} className="body">
                {source}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
