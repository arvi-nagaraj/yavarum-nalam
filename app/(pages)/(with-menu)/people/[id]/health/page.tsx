import { ComingSoon } from "@/components/ui/coming-soon";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.health };

export default function HealthPage() {
  return <ComingSoon title={phrases.titles.health} />;
}
