import { AskScreen } from "@/components/ask/ask-screen";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.ask };

export default function AskPage() {
  return <AskScreen />;
}
