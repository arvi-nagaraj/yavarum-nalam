import { Message } from "@/components/ui/message";
import { MiddleBlock } from "@/components/ui/middle-block";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";

export const generateMetadata = createTitle("visits");

export default async function VisitsPage() {
  const phrases = await getPhrases();
  return (
    <MiddleBlock>
      <Message centered="onLaptop" title={phrases.states.comingSoonTitle} />
    </MiddleBlock>
  );
}
