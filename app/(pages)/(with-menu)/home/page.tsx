import { ComingSoon } from "@/components/ui/coming-soon";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.home };

export default function HomePage() {
  return <ComingSoon title={phrases.titles.home} />;
}
