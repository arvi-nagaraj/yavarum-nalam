import { ButtonLink } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { getPhrases } from "@/server/language/get-phrases";

export default async function NotFoundPage() {
  const { states } = await getPhrases();
  return (
    <main className="p-5 laptop:p-7">
      <Message isPageTitle title={states.notFoundTitle} text={states.notFoundText}>
        <ButtonLink href="/home">{states.goHome}</ButtonLink>
      </Message>
    </main>
  );
}
