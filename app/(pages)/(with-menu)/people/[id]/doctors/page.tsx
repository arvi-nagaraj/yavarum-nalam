import { Message } from "@/components/ui/message";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.doctors };

export default function DoctorsPage() {
  return <Message title={phrases.states.comingSoonTitle} text={phrases.states.comingSoonText} />;
}
