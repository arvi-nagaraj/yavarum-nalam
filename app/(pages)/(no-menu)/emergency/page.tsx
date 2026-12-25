import { ComingSoon } from "@/components/ui/coming-soon";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.emergency };

export default function EmergencyPage() {
  return <ComingSoon title={phrases.titles.emergency} />;
}
