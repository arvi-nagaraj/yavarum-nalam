import { ButtonLink } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { MiddleBlock } from "@/components/ui/middle-block";
import { getPhrases } from "@/server/language/get-phrases";

export default async function NotFoundPage() {
  const { states } = await getPhrases();
  return (
    <main className="flex min-h-dvh flex-col p-5 laptop:p-7">
      <MiddleBlock>
        <Message
          isPageTitle
          centered="onLaptop"
          title={states.notFoundTitle}
          text={states.notFoundText}
        >
          <ButtonLink href="/home">{states.goHome}</ButtonLink>
        </Message>
      </MiddleBlock>
    </main>
  );
}
