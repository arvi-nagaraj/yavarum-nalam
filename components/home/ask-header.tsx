import Form from "next/form";
import { ReadyQuestions } from "@/components/home/ready-questions";
import { Button } from "@/components/ui/button";
import { Kolam } from "@/components/ui/kolam";
import { phrases } from "@/shared/phrases/en";
import { LONGEST_QUESTION_LETTERS } from "@/shared/schemas/ask";

const { ask, home } = phrases;

/** Questions that are ready to tap, and a box for any other. Both open Ask with the answer. */
export function AskHeader({ questions }: { questions: string[] | null }) {
  return (
    <header className="yn-header laptop:px-7!">
      <Kolam className="yn-kolam size-[calc(var(--space-7)*2.4)]" />
      <h1 className="display max-w-[8em]">{home.askTitle}</h1>
      <div className="mt-3 max-w-[calc(var(--read-width)-var(--space-7)*2)]">
        <ReadyQuestions key={questions?.join() ?? ""} questions={questions} />
      </div>
      <Form
        action="/ask"
        className="flex max-w-[calc(var(--read-width)-var(--space-7)*2)] items-center gap-3"
      >
        <input
          name="question"
          className="yn-type body min-w-0 flex-1"
          aria-label={ask.fieldLabel}
          placeholder={home.typeQuestion}
          maxLength={LONGEST_QUESTION_LETTERS}
          autoComplete="off"
          enterKeyHint="send"
          required
        />
        <Button type="submit" look="onHeader">
          {ask.send}
        </Button>
      </Form>
    </header>
  );
}
