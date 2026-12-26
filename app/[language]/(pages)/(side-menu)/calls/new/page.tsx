import { ComingSoon } from "@/components/ui/coming-soon";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";

export const generateMetadata = createTitle("afterCall");

export default async function AfterCallPage() {
  const phrases = await getPhrases();
  return <ComingSoon title={phrases.titles.afterCall} />;
}
