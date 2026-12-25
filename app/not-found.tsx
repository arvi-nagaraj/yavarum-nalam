import { ButtonLink } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { phrases } from "@/shared/phrases/en";

const { states } = phrases;

export default function NotFoundPage() {
  return (
    <main className="p-5 laptop:p-7">
      <Message isPageTitle title={states.notFoundTitle} text={states.notFoundText}>
        <ButtonLink href="/home">{states.goHome}</ButtonLink>
      </Message>
    </main>
  );
}
