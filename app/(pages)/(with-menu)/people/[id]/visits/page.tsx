import { Message } from "@/components/ui/message";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.visits };

export default function VisitsPage() {
  return <Message title={phrases.states.comingSoonTitle} text={phrases.states.comingSoonText} />;
}
