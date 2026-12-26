import { Message } from "@/components/ui/message";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";

export const generateMetadata = createTitle("visits");

export default async function VisitsPage() {
  const phrases = await getPhrases();
  return <Message title={phrases.states.comingSoonTitle} />;
}
