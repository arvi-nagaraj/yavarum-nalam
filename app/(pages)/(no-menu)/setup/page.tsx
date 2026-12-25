import { ComingSoon } from "@/components/ui/coming-soon";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.setup };

export default function SetupPage() {
  return <ComingSoon title={phrases.titles.setup} />;
}
