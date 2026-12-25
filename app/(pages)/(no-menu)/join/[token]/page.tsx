import { ComingSoon } from "@/components/ui/coming-soon";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.join };

export default function JoinPage() {
  return <ComingSoon title={phrases.titles.join} />;
}
