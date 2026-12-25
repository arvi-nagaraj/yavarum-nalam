import { AskButton } from "@/components/ui/ask-button";
import { phrases } from "@/shared/phrases/en";

const { landing } = phrases;

export function ExampleAnswer() {
  return (
    <div className="yn-note min-w-0 flex-[1_1_420px] gap-4! p-6!">
      <div className="flex items-center gap-4">
        <AskButton />
        <p className="voice">{landing.exampleQuestion}</p>
      </div>
      <div className="border-t border-line pt-4">
        <p className="fact">{landing.exampleMedicine}</p>
        <p className="body yn-muted">{landing.exampleDetails}</p>
      </div>
    </div>
  );
}
