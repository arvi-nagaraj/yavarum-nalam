import { MedicineList } from "@/components/medicines/medicine-list";
import { Icon } from "@/components/ui/icon";
import { Message } from "@/components/ui/message";
import { ResultRow } from "@/components/ui/result-row";
import { phrases } from "@/shared/phrases/en";
import type { AskAnswer } from "@/shared/schemas/ask";

export function AnswerView({ answer }: { answer: AskAnswer }) {
  if (answer.kind === "message") {
    return (
      <Message title={answer.title} text={answer.text}>
        {answer.phoneNumbers.map(({ label, phoneNumber }) => (
          <div key={phoneNumber} className="flex w-full max-w-phone-width flex-col gap-2 pt-2">
            <p className="body-strong">{label}</p>
            <a href={`tel:${phoneNumber}`} className="yn-btn yn-btn--wide number">
              <Icon name="call" />
              {phrases.emergency.callNumber(phoneNumber)}
            </a>
          </div>
        ))}
      </Message>
    );
  }

  return (
    <section className="flex max-w-read-width flex-col gap-4">
      <h2 className="fact">{answer.title}</h2>
      {answer.kind === "medicines" ? (
        <MedicineList medicines={answer.medicines} headingLevel={3} />
      ) : (
        <ul>
          {answer.results.map(({ id, ...result }) => (
            <ResultRow key={id} {...result} />
          ))}
        </ul>
      )}
    </section>
  );
}
