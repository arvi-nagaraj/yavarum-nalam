import { ComingSoon } from "@/components/ui/coming-soon";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.welcome };

export default function WelcomePage() {
  return <ComingSoon title={phrases.titles.welcome} />;
}
