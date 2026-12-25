import { ComingSoon } from "@/components/ui/coming-soon";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.visits };

export default function VisitsPage() {
  return <ComingSoon title={phrases.titles.visits} />;
}
