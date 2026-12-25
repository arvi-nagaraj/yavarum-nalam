import { ComingSoon } from "@/components/ui/coming-soon";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.papers };

export default function PapersPage() {
  return <ComingSoon title={phrases.titles.papers} />;
}
